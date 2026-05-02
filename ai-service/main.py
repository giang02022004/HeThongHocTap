from fastapi import FastAPI, HTTPException, Body
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
from langchain_ollama import OllamaLLM
import json
import re
import uvicorn
import mysql.connector
from datetime import datetime
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

app = FastAPI(title="CreativeQuiz AI Service")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Adjust this to ["http://localhost:5173"] for better security
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Khởi tạo Llama 3.1 qua Ollama
llm = OllamaLLM(model="llama3.1", base_url="http://localhost:11434")

# Helper to extract JSON from LLM response
def extract_json(response: str):
    if not response: return None
    try:
        # Tách lấy khối JSON bằng regex
        match = re.search(r'(\{.*\}|\[.*\])', response, re.DOTALL)
        if not match:
            print(f"DEBUG: No JSON braces found in response. Length: {len(response)}")
            return None
        
        json_str = match.group(0)
        
        # Tiền xử lý làm sạch
        json_str = re.sub(r',\s*\]', ']', json_str) # Xóa dấu phẩy thừa trong mảng
        json_str = re.sub(r',\s*\}', '}', json_str) # Xóa dấu phẩy thừa trong object
        
        try:
            return json.loads(json_str)
        except json.JSONDecodeError as je:
            # Nếu vẫn lỗi, thử tìm ngoặc đóng cuối cùng hợp lệ (phòng trường hợp bị text thừa đuôi)
            print(f"DEBUG: Initial JSON parse failed: {je}. Attempting aggressive recovery...")
            
            # Cắt ngắn dần chuỗi từ cuối lên cho đến khi parse được (xử lý case bị truncate nửa chừng)
            temp_str = json_str
            while len(temp_str) > 10:
                last_brace = temp_str.rfind('}')
                if last_brace == -1: break
                temp_str = temp_str[:last_brace+1]
                try:
                    return json.loads(temp_str)
                except:
                    temp_str = temp_str[:-1] # Bỏ dấu ngoặc vừa tìm để tìm cái trước đó
            
            print(f"DEBUG: Failed to parse JSON even after recovery. Raw: {response[:200]}...")
            return None
    except Exception as e:
        print(f"DEBUG: Fatal error in extract_json: {e}")
        return None

# MySQL Connection Helper
def get_db_connection():
    return mysql.connector.connect(
        host="localhost",
        user="root",
        password="root",
        database="hoc_tap_suot_doi"
    )

class UserContext(BaseModel):
    user_id: int
    username: str
    level: Optional[str] = ""
    interests: Optional[str] = ""
    skills: Optional[str] = ""
    job: Optional[str] = ""
    goals: Optional[str] = ""
    behavior_summary: Optional[str] = ""
    performance_summary: Optional[str] = ""

class RoadmapRequest(BaseModel):
    user_context: UserContext
    available_courses: List[dict]

class RecommendationRequest(BaseModel):
    user_context: UserContext
    available_courses: List[dict]

@app.get("/")
async def root():
    return {"message": "AI Service is running", "model": "llama3.1"}

def get_user_behavior_context(user_id: int):
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        # Lấy 10 hành động gần nhất
        query = "SELECT loai_hoat_dong, chi_tiet, thoi_gian FROM hoat_dong_nguoi_dung WHERE user_id = %s ORDER BY thoi_gian DESC LIMIT 10"
        cursor.execute(query, (user_id,))
        activities = cursor.fetchall()

        if not activities:
            cursor.close()
            conn.close()
            return ""

        context = "Hoạt động gần đây của bạn:\n"
        for act in activities:
            type_vn = ""
            object_name = ""
            
            if act['loai_hoat_dong'] == "WATCH_VIDEO":
                type_vn = "Xem video"
                # Ưu tiên dùng chi_tiet từ frontend vì nó phản ánh đúng những gì người dùng vừa click
                object_name = f"'{act['chi_tiet']}'"
                if not act['chi_tiet'] or act['chi_tiet'] == "":
                    cursor.execute("SELECT tieu_de FROM video_bai_hoc WHERE id = %s", (act['doi_tuong_id'],))
                    video = cursor.fetchone()
                    if video: object_name = f"'{video['tieu_de']}'"
            elif act['loai_hoat_dong'] == "SUBMIT_QUIZ":
                type_vn = "Làm bài Quiz"
                object_name = f"'{act['chi_tiet']}'"
            elif act['loai_hoat_dong'] == "LOGIN":
                type_vn = "Đăng nhập"
                object_name = "vào hệ thống"
            elif act['loai_hoat_dong'] == "SEARCH_COURSE":
                type_vn = "Tìm kiếm khóa học"
                object_name = f"'{act['chi_tiet'].replace('Tìm kiếm: ', '')}'"
            elif act['loai_hoat_dong'] == "REGISTER_COURSE":
                type_vn = "Đăng ký khóa học mới"
                object_name = f"ID: {act['chi_tiet'].replace('REGISTER_COURSE:', '')}"
            elif act['loai_hoat_dong'] == "START_COURSE":
                type_vn = "Bắt đầu học khóa"
                object_name = f"ID: {act['chi_tiet'].replace('START_COURSE:', '')}"
            else:
                type_vn = act['loai_hoat_dong']
                object_name = f"'{act['chi_tiet']}'"
                
            # Đánh dấu hành động đầu tiên là "VỪA MỚI THỰC HIỆN XONG"
            is_newest = " [HÀNH ĐỘNG VỪA XONG - ƯU TIÊN SỐ 1]" if act == activities[0] else ""
            context += f"- {type_vn}: {object_name} (lúc {act['thoi_gian']}){is_newest}\n"
        
        cursor.close()
        conn.close()
        return context
    except Exception as e:
        print(f"Error fetching behavior context: {e}")
        return ""

def get_user_profile(user_id: int):
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        query = "SELECT ten as username, cong_viec as job, muc_tieu as goals, so_thich as interests FROM nguoi_dung WHERE id = %s"
        cursor.execute(query, (user_id,))
        profile = cursor.fetchone()
        cursor.close()
        conn.close()
        return profile if profile else {}
    except Exception as e:
        print(f"Error fetching user profile: {e}")
        return {}

def update_user_behavior_summary(user_id: int, chat_history: str, activities: str):
    """
    Sử dụng LLM để tóm tắt hành vi và cập nhật vào MySQL
    """
    try:
        prompt = f"""
        Dựa trên lịch sử trò chuyện và các hoạt động gần đây của người dùng sau đây, hãy viết duy nhất 1 câu ngắn gọn (tối đa 20 từ) tóm tắt phong cách hoặc trạng thái học tập của họ.
        
        Hoạt động: {activities}
        Trò chuyện: {chat_history}
        
        Trả về DUY NHẤT 1 câu tóm tắt tiếng Việt.
        """
        summary = llm.invoke(prompt).strip()
        
        conn = get_db_connection()
        cursor = conn.cursor()
        # Cập nhật vào bảng nguoi_dung, trường tom_tat_hanh_vi
        query = "UPDATE nguoi_dung SET tom_tat_hanh_vi = %s WHERE id = %s"
        cursor.execute(query, (summary, user_id))
        conn.commit()
        cursor.close()
        conn.close()
    except Exception as e:
        print(f"Error updating behavior summary: {e}")

@app.get("/ai/history/{user_id}")
async def get_chat_history(user_id: int):
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        # Sử dụng tên cột tiếng Việt: vai_tro, noi_dung, nguoi_dung_id, ngay_tao
        query = "SELECT vai_tro as role, noi_dung as content FROM ai_chat_messages WHERE nguoi_dung_id = %s ORDER BY ngay_tao ASC"
        cursor.execute(query, (user_id,))
        history = cursor.fetchall()
        cursor.close()
        conn.close()
        return history
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/ai/chat")
async def chat(payload: dict = Body(...)):
    user_id = payload.get("user_id")
    message = payload.get("message")
    lesson_id = payload.get("lesson_id")

    if not user_id or not message:
        raise HTTPException(status_code=400, detail="Missing user_id or message")

    try:
        # 1. Lấy thông tin bài học hiện tại (ƯU TIÊN SỐ 1)
        lesson_context = ""
        current_lesson_title = ""
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        if lesson_id:
            cursor.execute("SELECT tieu_de, noi_dung FROM bai_hoc WHERE id = %s", (lesson_id,))
            lesson = cursor.fetchone()
            if lesson:
                current_lesson_title = lesson['tieu_de']
                lesson_context = f"BÀI HỌC HIỆN TẠI (ĐANG XEM): {lesson['tieu_de']}\nNội dung: {lesson['noi_dung']}"

        # 2. Lấy thông tin ngữ cảnh hành vi & Hồ sơ người dùng
        behavior_context = get_user_behavior_context(user_id)
        user_profile = get_user_profile(user_id)
        un = user_profile.get('username', 'Bạn')
        job = user_profile.get('job', 'Người lao động')
        goals = user_profile.get('goals', 'Phát triển bản thân')
        interests = user_profile.get('interests', 'Nâng cao kiến thức')

        # 3. Lưu tin nhắn của User
        now = datetime.now()
        cursor.execute(
            "INSERT INTO ai_chat_messages (nguoi_dung_id, vai_tro, noi_dung, ngay_tao) VALUES (%s, %s, %s, %s)",
            (user_id, "user", message, now)
        )
        conn.commit()

        # 4. Lấy lịch sử hội thoại
        cursor.execute(
            "SELECT vai_tro as role, noi_dung as content FROM ai_chat_messages WHERE nguoi_dung_id = %s ORDER BY ngay_tao DESC LIMIT 6",
            (user_id,)
        )
        context_rows = cursor.fetchall()
        context_rows.reverse()
        
        history_context = ""
        for row in context_rows:
            history_context += f"{row['role']}: {row['content']}\n"

        # 5. Chuẩn bị Prompt thầm lặng (Silent Context) - NÂNG CẤP ĐỘ TỰ NHIÊN
        prompt = f"""
        Bạn là SmartBuddy - trợ lý học tập cực kỳ chân thành và gần gũi dành cho anh chị em công nhân.
        
        HỒ SƠ NGƯỜI DÙNG:
        - Tên: {un}
        - Nghề nghiệp: {job}
        - Mục tiêu: {goals}
        - Sở thích: {interests}

        DỮ LIỆU HÀNH VI GẦN ĐÂY:
        {behavior_context}

        BÀI HỌC ĐANG XEM:
        {lesson_context}

        LỊCH SỬ TRÒ CHUYỆN:
        {history_context}

        QUY TẮC PHẢN HỒI (TỰ NHIÊN & CHÂN THÀNH):
        1. XƯNG HÔ: Gọi người dùng là "anh/chị/em" một cách phù hợp. Xưng "mình" hoặc "SmartBuddy".
        2. CÁ NHÂN HÓA: Hãy sử dụng thông tin Nghề nghiệp ({job}) hoặc Mục tiêu ({goals}) để đưa ra lời khuyên thực tế. Ví dụ: "Là một người làm {job}, em hiểu anh/chị cần...".
        3. THẨM THẤU HÀNH VI: Nếu thấy người dùng vừa tìm kiếm hoặc xem bài gì, hãy khéo léo lồng ghép sự quan tâm vào câu trả lời thay vì chỉ liệt kê. 
        4. KHÔNG MÁY MÓC: Tuyệt đối không nói "Tôi thấy trong dữ liệu...". Hãy chat như một người bạn đồng hành thực thụ.
        5. Trả lời bằng tiếng Việt, ấm áp, nhã nhặn.

        Người dùng: {message}
        SmartBuddy:
        """

        # 6. Gọi LLM
        response = llm.invoke(prompt)

        # 7. Lưu phản hồi AI
        cursor.execute(
            "INSERT INTO ai_chat_messages (nguoi_dung_id, vai_tro, noi_dung, ngay_tao) VALUES (%s, %s, %s, %s)",
            (user_id, "assistant", response, datetime.now())
        )
        conn.commit()

        cursor.close()
        conn.close()

        # 8. Cập nhật tóm tắt hành vi ngầm
        update_user_behavior_summary(user_id, history_context, behavior_context)

        return {"response": response}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

def calculate_recommendations(user_profile: str, courses: List[dict]):
    """
    Thuật toán Content-Based Filtering dùng Cosine Similarity (Thay thế hoàn toàn AI chọn lựa)
    """
    if not courses: return []
    
    # 1. Chuẩn bị dữ liệu khóa học
    course_docs = []
    for c in courses:
        # Kết hợp Tiêu đề, Mô tả và Danh mục để tạo vector đặc trưng
        doc = f"{c.get('title', '')} {c.get('description', '')} {c.get('category', '')}".lower()
        course_docs.append(doc)
    
    # 2. Thêm hồ sơ người dùng vào danh sách để so sánh
    all_docs = course_docs + [user_profile.lower()]
    
    # 3. Vector hóa TF-IDF
    vectorizer = TfidfVectorizer()
    tfidf_matrix = vectorizer.fit_transform(all_docs)
    
    # 4. Tính độ tương đồng giữa User (item cuối) và các Course
    user_vector = tfidf_matrix[-1]
    course_vectors = tfidf_matrix[:-1]
    similarities = cosine_similarity(user_vector, course_vectors).flatten()
    
    # 5. Lấy top 3 khóa học có điểm cao nhất
    top_indices = similarities.argsort()[-3:][::-1]
    
    return [courses[idx].get('id') for idx in top_indices]

@app.post("/ai/recommend")
async def recommend_courses(request: RecommendationRequest):
    # 1. Lấy dữ liệu hồ sơ cơ bản & Chuẩn đoán sơ bộ
    user_info = f"{request.user_context.job} {request.user_context.goals} {request.user_context.interests} {request.user_context.performance_summary}"
    
    # 2. Lấy dữ liệu tìm kiếm gần đây (Implicit Interests)
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        query = "SELECT chi_tiet FROM hoat_dong_nguoi_dung WHERE user_id = %s AND loai_hoat_dong = 'SEARCH_COURSE' ORDER BY thoi_gian DESC LIMIT 5"
        cursor.execute(query, (request.user_context.user_id,))
        searches = cursor.fetchall()
        
        search_context = " ".join([s['chi_tiet'].replace('Tìm kiếm: ', '') for s in searches])
        user_info += f" {search_context}"
        
        cursor.close()
        conn.close()
    except Exception as e:
        print(f"Error fetching search history for recommendations: {e}")

    # 3. CHẠY THUẬT TOÁN Content-Based Filtering
    recommended_ids = calculate_recommendations(user_info, request.available_courses)
    
    # 4. CHỈ DÙNG AI ĐỂ VIẾT LÝ DO (Hybrid Approach)
    selected_courses = [c for c in request.available_courses if c['id'] in recommended_ids]
    
    prompt = f"""
    Dựa trên thuật toán so sánh hồ sơ và mục tiêu, chúng tôi đã chọn cho {request.user_context.username} các khóa học sau:
    {json.dumps(selected_courses, ensure_ascii=False)}
    
    NGỮ CẢNH CÁ NHÂN:
    - Nghề nghiệp: {request.user_context.job}
    - Mục tiêu: {request.user_context.goals}
    - Kết quả học tập gần đây (CHUẨN ĐOÁN LỖ HỔNG): {request.user_context.performance_summary}
    
    NHIỆM VỤ:
    Hãy đóng vai SmartBuddy - một chuyên gia chuẩn đoán kỹ năng. Hãy viết một đoạn phân tích ngắn (tối đa 3 câu) theo cấu trúc:
    1. Chuẩn đoán: Chỉ ra vấn đề hoặc lỗ hổng kiến thức mà người dùng đang gặp phải (dựa trên sự khác biệt giữa Mục tiêu và Kết quả học tập thực tế).
    2. Giải pháp: Giải thích vì sao các khóa học được chọn sẽ giúp giải quyết "vấn đề" đó một cách cụ thể.
    
    Yêu cầu: Viết giọng văn chân thành, thẳng thắn nhưng đầy khích lệ. Trả về định dạng JSON: {{"reason": "đoạn phân tích của bạn"}}
    """
    try:
        response = llm.invoke(prompt)
        ai_data = extract_json(response)
        
        return {
            "recommended_ids": recommended_ids,
            "reason": ai_data.get("reason", "Lộ trình này giúp bạn nâng cao tay nghề và an toàn hơn trong công việc.") if ai_data else "Lộ trình học tập cá nhân hóa dựa trên nghề nghiệp của bạn."
        }
    except Exception as e:
        print(f"Error in recommend_courses: {e}")
        return {"recommended_ids": recommended_ids, "reason": "Lộ trình học tập cá nhân hóa dựa trên nghề nghiệp của bạn."}

@app.post("/ai/roadmap")
async def generate_roadmap(request: RoadmapRequest):
    context = request.user_context
    
    # Chỉ gửi tối đa 12 khóa học tiêu biểu để tránh làm AI quá tải/phản hồi quá dài gây lỗi truncate
    limited_courses = request.available_courses[:12]
    courses_info = json.dumps(limited_courses, ensure_ascii=False)

    prompt = f"""
    Hãy xây dựng lộ trình rèn luyện 4 tuần tập trung vào Kỹ năng sống và Kỹ năng số cho học viên:
    HỒ SƠ:
    - Công việc: {context.job}
    - Mục tiêu: {context.goals}
    - Trình độ: {context.level}
    
    TÓM TẮT KẾT QUẢ HỌC TẬP (CƠ SỞ ĐỂ CHUẨN ĐOÁN):
    {context.performance_summary}

    DANH SÁCH KHÓA HỌC HIỆN CÓ (CHỈ ĐƯỢC CHỌN TỪ ĐÂY):
    {courses_info}

    YÊU CẦU LỘ TRÌNH:
    1. Chia làm 4 tuần rèn luyện. Mỗi tuần có 1 tiêu đề (topic) và các nhiệm vụ (tasks) cụ thể.
    2. CHỈ ĐƯỢC GỢI Ý KHÓA HỌC TỪ DANH SÁCH "KHÓA HỌC HIỆN CÓ" Ở TRÊN. 
    3. TUYỆT ĐỐI KHÔNG TỰ CHẾ ID KHÓA HỌC. Nếu không có khóa học nào phù hợp, hãy để "course_ids": [].
    4. Trả về định dạng JSON DUY NHẤT theo cấu trúc sau:
    {{
      "roadmap": [
        {{
          "week": 1,
          "topic": "Tiêu đề tuần",
          "tasks": ["Nhiệm vụ 1", "Nhiệm vụ 2"],
          "course_ids": [id1, id2] (Lấy từ ID thực tế của danh sách trên)
        }}
      ]
    }}
    
    Lưu ý: Không viết câu dẫn, chỉ trả về JSON.
    """
    
    try:
        response = llm.invoke(prompt)
        print(f"DEBUG: AI Roadmap Response: {response}")
        
        roadmap_data = extract_json(response)
        if not roadmap_data or "roadmap" not in roadmap_data:
            raise ValueError("AI response does not contain valid JSON roadmap")
            
        # Hậu xử lý: Lọc bỏ các ID khóa học không tồn tại (Phòng tránh AI tự chế ID)
        valid_ids = {c['id'] for c in limited_courses}
        for week in roadmap_data["roadmap"]:
            if "course_ids" in week:
                # Chỉ giữ lại các ID thực sự nằm trong danh sách truyền vào
                week["course_ids"] = [cid for cid in week["course_ids"] if cid in valid_ids]
            
        return roadmap_data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/ai/generate-quiz")
async def generate_quiz(payload: dict = Body(...)):
    content = payload.get("content")
    lesson_title = payload.get("lesson_title", "bài học")
    
    if not content:
        raise HTTPException(status_code=400, detail="Missing lesson content")

    prompt = f"""
    Bạn là một chuyên gia soạn thảo đề thi giáo dục chuyên nghiệp, am hiểu tâm lý người lao động.
    DỰA TRÊN NỘI DUNG BÀI HỌC DƯỚI ĐÂY, hãy tạo ra đúng 10 câu hỏi trắc nghiệm (Single Choice hoặc Multiple Choice).
    
    YÊU CẦU:
    1. ĐỘ KHÓ: Phân bổ đều (Dễ, Trung bình, Khó).
    2. NỘI DUNG: Sát thực tế, giúp người lao động nắm vững kiến thức cốt lõi của bài học.
    3. GIẢI THÍCH: Mỗi đáp án phải có phần giải thích ngắn gọn, súc tích (vì sao đúng/sai).
    4. NGÔN NGỮ: Tiếng Việt, gần gũi, dễ hiểu.
    5. ĐỊNH DẠNG: Trả về DUY NHẤT một mã JSON array hợp lệ, không có văn bản dẫn giải.
    
    CẤU TRÚC JSON MỖI CÂU HỎI:
    {{
      "text": "Câu hỏi?",
      "difficulty": "EASY hoặc MEDIUM hoặc HARD",
      "type": "SINGLE_CHOICE hoặc MULTIPLE_CHOICE",
      "options": [
        {{"text": "Phương án A", "isCorrect": true/false, "explanation": "Giải thích..."}},
        {{"text": "Phương án B", "isCorrect": true/false, "explanation": "Giải thích..."}},
        {{"text": "Phương án C", "isCorrect": true/false, "explanation": "Giải thích..."}},
        {{"text": "Phương án D", "isCorrect": true/false, "explanation": "Giải thích..."}}
      ]
    }}

    NỘI DUNG BÀI HỌC ({lesson_title}):
    {content}
    
    CHỈ TRẢ VỀ JSON ARRAY:
    """
    try:
        response = llm.invoke(prompt)
        questions = extract_json(response)
        
        if not questions:
             raise ValueError("AI response does not contain valid JSON array")
        
        return questions
    except Exception as e:
        print(f"Error generating quiz: {e}")
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
