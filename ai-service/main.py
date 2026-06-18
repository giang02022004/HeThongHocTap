import os
import base64
import cv2
import numpy as np
import requests
import json
from fastapi import FastAPI, HTTPException, UploadFile, File
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware
from typing import List, Optional, Dict
from recommendation_engine import HybridRecommendationEngine
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv()
try:
    from insightface.app import FaceAnalysis
    import onnxruntime
except ImportError:
    pass

# Khởi tạo engine 1 lần duy nhất (tránh overhead mỗi request)
_engine = HybridRecommendationEngine()

app = FastAPI()

# Cấu hình CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- CẤU HÌNH OLLAMA ---
OLLAMA_URL = "http://localhost:11434/api/generate"
OLLAMA_MODEL = "gemma2:9b" # Bạn có thể đổi thành mistral, gemma...

# --- CẤU HÌNH GEMINI ---
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
if GEMINI_API_KEY:
    genai.configure(api_key=GEMINI_API_KEY)
    print("GEMINI: Đã cấu hình thành công!")
else:
    print("GEMINI: Không tìm thấy API Key, sẽ chỉ sử dụng Ollama.")

# --- CẤU HÌNH FACE RECOGNITION (INSIGHTFACE) ---
face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
try:
    face_app = FaceAnalysis(name='buffalo_l')
    face_app.prepare(ctx_id=-1, det_size=(640, 640)) # ctx_id=-1 dùng CPU, đổi thành 0 nếu có GPU
    INSIGHTFACE_READY = True
    print("INSIGHTFACE: Mô hình đã được tải thành công!")
except Exception as e:
    print(f"INSIGHTFACE Lỗi khởi tạo: {e}")
    INSIGHTFACE_READY = False

# --- MODELS ---
class ChatRequest(BaseModel):
    message: str
    context: Optional[str] = ""
    available_courses: List[dict] = []


class RoadmapRequest(BaseModel):
    user_context: dict
    available_courses: List[dict]

class QuizRequest(BaseModel):
    content: str
    lesson_title: Optional[str] = ""

class FaceVerifyRequest(BaseModel):
    img1_base64: str
    img2_base64: str

class CourseSignalDTO(BaseModel):
    id: int
    title: str
    description: Optional[str] = ""
    level: Optional[str] = ""
    category: Optional[str] = ""
    imageUrl: Optional[str] = ""

class CompanyEnrollmentDTO(BaseModel):
    user_id: int
    course_ids: List[int] = []

class SmartRecommendRequest(BaseModel):
    user_profile: dict                          # id, username, level, interests, skills, job, goals
    skill_scores: Dict[str, Optional[float]] = {}   # {category_name: avg_score}
    available_courses: List[CourseSignalDTO] = []
    company_enrollments: List[CompanyEnrollmentDTO] = []
    user_enrolled_ids: List[int] = []
    top_n: int = 6

# --- UTILS ---
def extract_json(text):
    """Bóc tách JSON từ chuỗi văn bản của AI"""
    try:
        # Tìm vị trí bắt đầu và kết thúc của mảng [ ] hoặc đối tượng { }
        start_idx = text.find('[')
        if start_idx == -1: start_idx = text.find('{')
        
        end_idx = text.rfind(']')
        if end_idx == -1: end_idx = text.rfind('}')
        
        if start_idx != -1 and end_idx != -1:
            json_str = text[start_idx:end_idx+1]
            return json.loads(json_str)
        return json.loads(text)
    except:
        return None

def call_ollama(prompt, system_prompt="", is_json=False):
    try:
        full_prompt = f"System: {system_prompt}\n\nUser: {prompt}\nAI:"
        print(f"DEBUG: Dang goi Ollama ({'JSON' if is_json else 'Text'}) - Prompt: {len(prompt)} ky tu...")
        
        payload = {
            "model": OLLAMA_MODEL,
            "prompt": full_prompt,
            "stream": False,
            "options": {
                "temperature": 0, # Tuyệt đối để đảm bảo tính chính xác
                "num_ctx": 32768    # Mo rong bo nho de xu ly prompt dai
            }
        }
        if is_json:
            payload["format"] = "json"
            
        response = requests.post(OLLAMA_URL, json=payload, timeout=180) # Tang timeout len 3 phut
        
        if response.status_code == 200:
            res_text = response.json().get("response", "")
            print(f"DEBUG: Ollama tra ve: {res_text[:100]}...") 
            return res_text
        return ""
    except Exception as e:
        print(f"Ollama Connection Error: {e}")
        return ""

def call_ai_with_fallback(prompt, system_prompt="", is_json=False):
    """
    Ưu tiên gọi Gemini. Nếu Gemini không cấu hình, hết quota, 
    hoặc gặp lỗi mạng, tự động fallback sang Ollama chạy local.
    """
    if GEMINI_API_KEY:
        try:
            print(f"DEBUG: Dang goi Gemini ({'JSON' if is_json else 'Text'}) - Prompt: {len(prompt)} ky tu...")
            
            # Khởi tạo model, có thể dùng gemini-flash-latest cho tốc độ
            model = genai.GenerativeModel('gemini-flash-latest') 
            
            full_prompt = f"System Instruction: {system_prompt}\n\nUser Request: {prompt}"
            
            # Cấu hình JSON nếu cần
            generation_config = genai.types.GenerationConfig(temperature=0)
            if is_json:
                generation_config.response_mime_type = "application/json"
            
            response = model.generate_content(
                full_prompt,
                generation_config=generation_config
            )
            
            res_text = response.text
            print(f"DEBUG: Gemini tra ve: {res_text[:100]}...")
            return res_text
            
        except Exception as e:
            print(f"GEMINI ERROR: {e}. Dang tu dong fallback sang Ollama...")
            # Xảy ra lỗi (Rate Limit, Quota Exceeded, API Error...), chạy tiếp xuống Ollama
            pass
            
    # Fallback to Ollama
    return call_ollama(prompt, system_prompt, is_json)

def decode_image(b64_str, grayscale=True):
    try:
        if "," in b64_str: b64_str = b64_str.split(",")[1]
        img_data = base64.b64decode(b64_str)
        nparr = np.frombuffer(img_data, np.uint8)
        if grayscale:
            return cv2.imdecode(nparr, cv2.IMREAD_GRAYSCALE)
        return cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    except: return None

def get_face(img):
    # Dùng cho các tác vụ LBPH cũ nếu không có InsightFace
    faces = face_cascade.detectMultiScale(img, 1.3, 5)
    if len(faces) == 0: return None
    (x, y, w, h) = sorted(faces, key=lambda f: f[2]*f[3], reverse=True)[0]
    return cv2.resize(img[y:y+h, x:x+w], (200, 200))

def get_face_embedding(img_color):
    """Sử dụng InsightFace để trích xuất embedding khuôn mặt"""
    if not INSIGHTFACE_READY: return None
    faces = face_app.get(img_color)
    if len(faces) == 0: return None
    # Lấy khuôn mặt có xác suất cao nhất (hoặc diện tích lớn nhất)
    # faces trả về list các Object Face của InsightFace
    return faces[0].embedding

# --- ENDPOINTS ---

@app.post("/ai/smart-recommend")
async def smart_recommend(request: SmartRecommendRequest):
    """Gợi ý khóa học thông minh bằng Hybrid 3-Layer Engine."""
    try:
        user_profile = request.user_profile
        skill_scores = request.skill_scores
        available_courses = [c.dict() for c in request.available_courses]
        company_enrollments = [e.dict() for e in request.company_enrollments]

        print(f"[SmartRecommend] User {user_profile.get('username')} | "
              f"{len(available_courses)} courses | "
              f"{len(company_enrollments)} company users | "
              f"skill_scores: {list(skill_scores.keys())}")

        result = _engine.recommend(
            user_profile=user_profile,
            skill_scores=skill_scores,
            available_courses=available_courses,
            company_enrollments=company_enrollments,
            user_enrolled_ids=request.user_enrolled_ids,
            top_n=request.top_n,
        )

        print("[SmartRecommend] -> {} goi y, {} skill gaps".format(
            len(result.get('recommendations', [])),
            len(result.get('skill_gaps', []))
        ))
        return result
    except Exception as e:
        print(f"[SmartRecommend] ERROR: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/ai/chat")
async def ai_chat(request: ChatRequest):
    system = (
        "Bạn là SmartBuddy, trợ lý học tập tiếng Việt thông minh. "
        "Hãy trả lời thật ngắn gọn, súc tích, đi thẳng vào trọng tâm vấn đề. "
        "Không giải thích dông dài hoặc quá chi tiết trừ khi người dùng yêu cầu rõ ràng. "
    )
    
    if "nguy cơ bỏ học" in request.message.lower():
        system = "Bạn là AI SmartBuddy. Nhiệm vụ của bạn là viết đúng 1 câu động viên người dùng quay lại học. BẮT BUỘC TRẢ LỜI 100% BẰNG TIẾNG VIỆT. TUYỆT ĐỐI KHÔNG SỬ DỤNG TIẾNG ANH. KHÔNG DÙNG DẤU NGOẶC KÉP. CHỈ IN RA CÂU NÓI CỦA BẠN."
    
    # NLP RAG Matching (TF-IDF) để tìm khóa học liên quan
    related_courses_text = ""
    # Xác định intent: Chỉ gợi ý nếu người dùng có ý định hỏi về khóa học
    intent_keywords = ["gợi ý", "khoá học", "khóa học", "phù hợp", "học gì", "tư vấn", "lộ trình", "đăng ký", "tìm khóa"]
    wants_course = any(kw in request.message.lower() for kw in intent_keywords)
    
    if wants_course:
        system += " CHÚ Ý: CHỈ gợi ý các khóa học có trong DANH SÁCH KHÓA HỌC LIÊN QUAN ở NGỮ CẢNH. TUYỆT ĐỐI KHÔNG giới thiệu Udemy, Coursera hay các nền tảng bên ngoài."
    
    if request.available_courses and wants_course:
        try:
            from sklearn.feature_extraction.text import TfidfVectorizer
            from sklearn.metrics.pairwise import cosine_similarity
            
            course_texts = []
            for c in request.available_courses:
                text = " ".join(filter(None, [c.get("title"), c.get("description"), c.get("category")]))
                course_texts.append(text)
                
            if course_texts:
                vectorizer = TfidfVectorizer(analyzer="word", ngram_range=(1, 2))
                corpus = [request.message] + course_texts
                tfidf_matrix = vectorizer.fit_transform(corpus)
                sims = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:])[0]
                
                top_indices = sims.argsort()[-3:][::-1]
                suggested = []
                suggested_objs = []
                for idx in top_indices:
                    if sims[idx] > 0.01:  # Hạ ngưỡng để luôn cố gắng tìm
                        c = request.available_courses[idx]
                        suggested.append(f"- {c.get('title')} ({c.get('category','')})")
                        suggested_objs.append(c)
                
                # Nếu không khớp từ khóa nào, lấy đại 2 khóa học đầu tiên làm gợi ý mặc định
                if not suggested and len(request.available_courses) > 0:
                    for c in request.available_courses[:2]:
                        suggested.append(f"- {c.get('title')} ({c.get('category','')})")
                        suggested_objs.append(c)

                if suggested:
                    related_courses_text = "\n\nDANH SÁCH KHÓA HỌC LIÊN QUAN ĐANG CÓ SẴN (BẠN CHỈ ĐƯỢC GỢI Ý NHỮNG KHÓA NÀY):\n" + "\n".join(suggested)
        except Exception as e:
            print(f"Chat RAG Error: {e}")

    prompt = f"Ngữ cảnh bài học hiện tại: {request.context}{related_courses_text}\nCâu hỏi của người dùng: {request.message}"
    answer = call_ai_with_fallback(prompt, system)
    
    if not answer and 'suggested_objs' in locals() and suggested_objs:
        answer = "Dưới đây là một số khóa học phù hợp với yêu cầu của bạn:"
        
    return {
        "response": answer if answer else "Xin lỗi, hệ thống AI đang quá tải, vui lòng thử lại sau.",
        "suggestedCourses": suggested_objs if 'suggested_objs' in locals() else []
    }

@app.post("/ai/roadmap")
async def ai_roadmap(request: RoadmapRequest):
    print(f"DEBUG: Bat dau tao lo trinh cho user {request.user_context['username']}...")
    system = """Bạn là chuyên gia định hướng giáo dục SmartBuddy.
    Hãy thiết kế lộ trình học tập dựa trên danh sách khóa học được cung cấp.
    QUY TẮC TỐI THƯỢNG:
    1. KHÔNG ĐƯỢC ĐỂ TRỐNG LỘ TRÌNH. Nếu không có khóa học nào khớp 100% với sở thích, hãy chọn bất kỳ khóa học nào có nội dung gần nhất hoặc các khóa học kỹ năng mềm/kiến thức cơ bản trong danh sách để đảm bảo lộ trình luôn có ít nhất 2-3 tuần.
    2. CHỈ ĐƯỢC CHỌN ID KHÓA HỌC (SỐ NGUYÊN) TỪ DANH SÁCH 'Available Courses' DƯỚI ĐÂY. KHÔNG TỰ TẠO ID MỚI.
    3. NGÔN NGỮ: BẮT BUỘC toàn bộ nội dung văn bản (topic, tasks) phải được viết bằng TIẾNG VIỆT hoàn toàn.
    4. Trả về JSON: {"roadmap": [{"week": 1, "topic": "...", "tasks": [...], "course_ids": [...]}]}"""
    
    available_ids = [c.get('id') for c in request.available_courses if isinstance(c, dict)]
    print(f"DEBUG: Danh sach ID kha dung gui cho AI: {available_ids}")
    prompt = f"User: {request.user_context}\nAvailable Courses: {request.available_courses}"
    response = call_ai_with_fallback(prompt, system, is_json=True)
    # Log toàn bộ để kiểm tra
    print(f"DEBUG: Ollama Roadmap Raw: {response}")
    data = extract_json(response)
    
    # Robust Parsing
    if isinstance(data, list):
        return {"roadmap": data}
    if isinstance(data, dict):
        if "roadmap" in data:
            return data
        # Nếu AI trả về object nhưng không có key roadmap, hãy thử tìm các key tương tự
        for key in ["weeks", "data", "plan"]:
            if key in data and isinstance(data[key], list):
                return {"roadmap": data[key]}
        # Nếu vẫn không thấy, bọc chính object đó vào list
        return {"roadmap": [data]}
        
    return {"roadmap": [], "error": "AI trả về định dạng không thể xử lý."}

@app.post("/ai/recommend")
async def ai_recommend(request: RoadmapRequest):
    system = """Bạn là chuyên gia tư vấn khóa học SmartBuddy. 
    HÃY CHỈ CHỌN KHÓA HỌC TỪ DANH SÁCH ĐƯỢC CUNG CẤP DƯỚI ĐÂY.
    TUYỆT ĐỐI KHÔNG ĐƯỢC TỰ TẠO ID MỚI HOẶC GỢI Ý ID KHÔNG CÓ TRONG DANH SÁCH.
    YÊU CẦU:
    1. So sánh sở thích người dùng với 'Available Courses' và chọn ra các ID thực tế.
    2. Viết lý do tư vấn thật thuyết phục BẰNG TIẾNG VIỆT.
    Trả về JSON: {"recommended_ids": [id1, id2], "reason": "Lý do bằng tiếng Việt..."}"""
    
    prompt = f"User: {request.user_context}\nCourses: {request.available_courses}"
    response = call_ai_with_fallback(prompt, system, is_json=True)
    data = extract_json(response)
    if data:
        # Đảm bảo trả về dict có key "recommended_ids"
        if isinstance(data, list):
            return {"recommended_ids": data, "reason": "Dựa trên sở thích của bạn."}
        if isinstance(data, dict) and "recommended_ids" not in data:
            # Nếu AI trả về format khác, thử tìm list trong đó
            for k, v in data.items():
                if isinstance(v, list):
                    return {"recommended_ids": v, "reason": data.get("reason", "Gợi ý cho bạn.")}
        return data
    return {"recommended_ids": [], "reason": "Không thể phân tích gợi ý lúc này."}

@app.post("/ai/generate-quiz")
async def ai_generate_quiz(request: QuizRequest):
    system = "Tạo 5 câu hỏi trắc nghiệm tiếng Việt từ nội dung sau. Trả về JSON array: [{'text': '...', 'options': [{'text': '...', 'isCorrect': true, 'explanation': '...'}], 'difficulty': '...'}]"
    response = call_ai_with_fallback(request.content, system, is_json=True)
    data = extract_json(response)
    if data: return data
    return []

@app.post("/ai/face-verify")
async def face_verify(request: FaceVerifyRequest):
    # Sử dụng ảnh màu cho InsightFace, grayscale cho LBPH fallback
    img_stored_color = decode_image(request.img1_base64, grayscale=False)
    img_captured_color = decode_image(request.img2_base64, grayscale=False)
    
    if img_stored_color is None or img_captured_color is None:
        return {"verified": False, "message": "Lỗi dữ liệu ảnh!"}
        
    if INSIGHTFACE_READY:
        # Nhận diện bằng công nghệ ArcFace SOTA
        emb1 = get_face_embedding(img_stored_color)
        emb2 = get_face_embedding(img_captured_color)
        
        if emb1 is None or emb2 is None:
            return {"verified": False, "distance": 1.0, "message": "Không tìm thấy khuôn mặt trong ảnh!"}
            
        # Tính toán Cosine Similarity
        sim = np.dot(emb1, emb2) / (np.linalg.norm(emb1) * np.linalg.norm(emb2))
        threshold = 0.45 # Ngưỡng chuẩn cho buffalo_l ArcFace
        is_verified = bool(sim > threshold)
        
        print(f"DEBUG: InsightFace Verify - Similarity: {sim:.4f}, Threshold: {threshold}, Result: {is_verified}")
        return {
            "verified": is_verified,
            "similarity": float(sim), # Càng gần 1 càng giống nhau
            "distance": float(1 - sim), # Tính distance từ similarity để tương thích ngược front-end (nếu cần)
            "message": "Thành công!" if is_verified else "Không khớp!"
        }
    else:
        # Fallback chạy code LBPH cũ nếu chưa tải được model InsightFace
        img_stored = cv2.cvtColor(img_stored_color, cv2.COLOR_BGR2GRAY)
        img_captured = cv2.cvtColor(img_captured_color, cv2.COLOR_BGR2GRAY)
        
        face_stored = get_face(img_stored)
        face_captured = get_face(img_captured)
        
        if face_stored is None or face_captured is None:
            return {"verified": False, "message": "Không tìm thấy khuôn mặt!"}
            
        local_recognizer = cv2.face.LBPHFaceRecognizer_create()
        local_recognizer.train([face_stored], np.array([1]))
        label, confidence = local_recognizer.predict(face_captured)
        
        threshold = 45.0 
        is_verified = confidence < threshold
        print(f"DEBUG: LBPH Fallback Verify - Distance: {confidence:.2f}, Threshold: {threshold}, Result: {is_verified}")
        return {
            "verified": bool(is_verified),
            "distance": float(confidence),
            "message": "Thành công!" if is_verified else "Không khớp!"
        }

@app.get("/")
async def root():
    return {"status": "AI Service Running (Ollama + OpenCV Mode)"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
