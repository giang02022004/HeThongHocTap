"""
Smart Recommendation Engine - Hybrid 3 Layers
==============================================
Layer 1: Skill Gap Analysis      (weight 45%) - Kỹ năng còn thiếu
Layer 2: Content-based Filtering (weight 35%) - TF-IDF Cosine Similarity  
Layer 3: Collaborative Filtering (weight 20%) - Người dùng tương tự
"""

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.neural_network import MLPRegressor
from typing import List, Dict, Optional


# ─────────────────────────────────────────────
# LAYER 1: SKILL GAP ANALYSIS
# ─────────────────────────────────────────────
class SkillGapAnalyzer:
    """Phân tích kỹ năng còn thiếu dựa trên điểm quiz theo Category.
    Category nào điểm < 70 hoặc chưa học → cần ưu tiên gợi ý.
    """

    THRESHOLD = 70.0

    def analyze(self, skill_scores: Dict[str, Optional[float]], available_courses: List[Dict]) -> Dict[int, float]:
        """Trả về {course_id: weight} — weight cao hơn nghĩa là cần học hơn."""
        if not skill_scores:
            return {}

        # Xác định các category có skill gap
        gap_map: Dict[str, float] = {}
        for category, score in skill_scores.items():
            if score is None:
                gap_map[category.lower().strip()] = 1.0        # Chưa từng học
            elif score < self.THRESHOLD:
                gap_map[category.lower().strip()] = (self.THRESHOLD - score) / self.THRESHOLD

        course_weights: Dict[int, float] = {}
        for course in available_courses:
            cat = (course.get("category") or "").lower().strip()
            for gap_cat, gap_weight in gap_map.items():
                if gap_cat in cat or cat in gap_cat:
                    course_weights[course["id"]] = max(course_weights.get(course["id"], 0), gap_weight)
                    break

        return course_weights

    def get_skill_gaps(self, skill_scores: Dict[str, Optional[float]]) -> List[Dict]:
        """Trả về danh sách skill gap để hiển thị chart trên frontend."""
        gaps = []
        for category, score in skill_scores.items():
            if score is None:
                gap_level, label = "critical", "Chưa học"
            elif score >= 80:
                gap_level, label = "good", f"{score:.0f}/100"
            elif score >= 60:
                gap_level, label = "warning", f"{score:.0f}/100"
            else:
                gap_level, label = "critical", f"{score:.0f}/100"

            gaps.append({
                "category": category,
                "score": score,
                "label": label,
                "gap_level": gap_level
            })

        # Sắp xếp: critical trước, good sau
        gaps.sort(key=lambda x: (x["score"] is not None, x["score"] or 0))
        return gaps


# ─────────────────────────────────────────────
# LAYER 2: CONTENT-BASED FILTERING (TF-IDF)
# ─────────────────────────────────────────────
class ContentBasedFilter:
    """So khớp profile người dùng với mô tả khóa học qua TF-IDF Cosine Similarity.
    Dùng char n-grams (2-4) để xử lý tốt tiếng Việt không dấu / có dấu.
    """

    def compute_scores(self, user_profile: Dict, available_courses: List[Dict]) -> Dict[int, float]:
        """Trả về {course_id: similarity_score}."""
        if not available_courses:
            return {}

        user_text = " ".join(filter(None, [
            user_profile.get("interests", ""),
            user_profile.get("skills", ""),
            user_profile.get("goals", ""),
            user_profile.get("job", ""),
            user_profile.get("level", ""),
        ]))

        if not user_text.strip():
            return {}

        course_texts, course_ids = [], []
        for c in available_courses:
            text = " ".join(filter(None, [
                c.get("title", ""),
                c.get("description", ""),
                c.get("category", ""),
                c.get("level", ""),
            ]))
            if text.strip():
                course_texts.append(text)
                course_ids.append(c["id"])

        if not course_texts:
            return {}

        try:
            vectorizer = TfidfVectorizer(analyzer="char_wb", ngram_range=(2, 4), max_features=5000)
            corpus = [user_text] + course_texts
            tfidf_matrix = vectorizer.fit_transform(corpus)
            sims = cosine_similarity(tfidf_matrix[0], tfidf_matrix[1:])[0]
            return {course_ids[i]: float(sims[i]) for i in range(len(course_ids))}
        except Exception as e:
            print(f"[ContentBased] TF-IDF error: {e}")
            return {}


# ─────────────────────────────────────────────
# LAYER 3: COLLABORATIVE FILTERING
# ─────────────────────────────────────────────
class CollaborativeFilter:
    """User-based Collaborative Filtering trong cùng công ty.
    Xây dựng User×Course matrix → tìm người dùng tương tự → gợi ý khóa của họ.
    """

    MIN_SIMILARITY = 0.15

    def compute_scores(
        self,
        current_user_id: int,
        user_enrolled_ids: List[int],
        company_enrollments: List[Dict],
        available_courses: List[Dict],
    ) -> Dict[int, float]:
        """Trả về {course_id: score}."""
        if not company_enrollments or len(company_enrollments) < 2:
            return {}

        all_user_ids = list({e["user_id"] for e in company_enrollments})
        all_course_ids = [c["id"] for c in available_courses]

        if not all_user_ids or not all_course_ids:
            return {}

        user_idx = {uid: i for i, uid in enumerate(all_user_ids)}
        course_idx = {cid: i for i, cid in enumerate(all_course_ids)}

        # Xây dựng ma trận nhị phân User × Course
        matrix = np.zeros((len(all_user_ids), len(all_course_ids)))
        for enrollment in company_enrollments:
            uid = enrollment["user_id"]
            for cid in enrollment.get("course_ids", []):
                if uid in user_idx and cid in course_idx:
                    matrix[user_idx[uid]][course_idx[cid]] = 1.0

        if current_user_id not in user_idx:
            return {}

        current_vec = matrix[user_idx[current_user_id]].reshape(1, -1)
        if current_vec.sum() == 0:
            return {}

        sims = cosine_similarity(current_vec, matrix)[0]
        sims[user_idx[current_user_id]] = 0  # Loại bỏ bản thân

        # Tổng hợp điểm khóa học có trọng số theo similarity
        course_scores = np.zeros(len(all_course_ids))
        for i, sim in enumerate(sims):
            if sim >= self.MIN_SIMILARITY:
                course_scores += sim * matrix[i]

        return {cid: float(course_scores[idx]) for cid, idx in course_idx.items() if course_scores[idx] > 0}


# ─────────────────────────────────────────────
# NEURAL HYBRID RECOMMENDER (MLP MULTI-LAYER PERCEPTRON)
# ─────────────────────────────────────────────
class NeuralHybridRecommender:
    """Mô hình gợi ý mạng Nơ-ron lai sử dụng Multi-Layer Perceptron (MLP).
    Tự học trọng số phi tuyến từ điểm Skill Gap, Content-based và Collaborative filtering
    dựa trên lịch sử đăng ký của học viên hiện tại.
    """

    def __init__(self):
        # Thiết kế mạng nơ-ron nhỏ gọn phù hợp với số lượng khóa học thực tế
        self.model = MLPRegressor(
            hidden_layer_sizes=(16, 8),
            activation="relu",
            solver="lbfgs",      # lbfgs hội tụ cực tốt và nhanh trên tập dữ liệu nhỏ
            max_iter=1000,
            random_state=42
        )

    def _encode_level(self, level_str: str) -> float:
        l = (level_str or "").lower().strip()
        if "khó" in l or "kho" in l or "advanced" in l:
            return 1.0
        elif "trung bình" in l or "trung binh" in l or "intermediate" in l:
            return 0.5
        return 0.0

    def fit_and_predict(
        self,
        courses: List[Dict],
        user_enrolled_ids: List[int],
        gap_scores: Dict[int, float],
        content_scores: Dict[int, float],
        collab_scores: Dict[int, float]
    ) -> Optional[Dict[int, float]]:
        """Huấn luyện mô hình MLP trên toàn bộ khóa học và dự đoán.
        - Trả về {course_id: predicted_score} hoặc None nếu không đủ dữ liệu/lỗi.
        """
        # Cần có ít nhất 1 khóa đã đăng ký (positive) và 1 khóa chưa đăng ký (negative)
        # để huấn luyện. Đồng thời tổng số khóa tối thiểu là 3.
        enrolled_set = set(user_enrolled_ids)
        positive_courses = [c for c in courses if c["id"] in enrolled_set]
        negative_courses = [c for c in courses if c["id"] not in enrolled_set]

        if len(positive_courses) < 1 or len(negative_courses) < 1 or len(courses) < 3:
            print("[NeuralHybrid] Not enough samples to train MLP (Needs >= 1 positive, >= 1 negative, and >= 3 total).")
            return None

        # Chuẩn bị dữ liệu đặc trưng (X) và nhãn (y)
        X, y = [], []
        course_ids = []

        for c in courses:
            cid = c["id"]
            level_val = self._encode_level(c.get("level", ""))
            
            # Feature vector: [Skill Gap, Content Sim, Collab Score, Level Encod]
            feature = [
                gap_scores.get(cid, 0.0),
                content_scores.get(cid, 0.0),
                collab_scores.get(cid, 0.0),
                level_val
            ]
            X.append(feature)
            y.append(1.0 if cid in enrolled_set else 0.0)
            course_ids.append(cid)

        X = np.array(X)
        y = np.array(y)

        try:
            # Huấn luyện mô hình
            self.model.fit(X, y)
            
            # Dự đoán khả năng đăng ký cho toàn bộ khóa học
            predictions = self.model.predict(X)
            
            # Giới hạn điểm số dự đoán trong khoảng [0, 1]
            predictions = np.clip(predictions, 0.0, 1.0)
            
            print(f"[NeuralHybrid] MLP training successful on {len(courses)} samples.")
            return {course_ids[i]: float(predictions[i]) for i in range(len(course_ids))}
        except Exception as e:
            print(f"[NeuralHybrid] Error during MLP training/prediction: {e}")
            return None


# ─────────────────────────────────────────────
# HYBRID ENGINE (tổng hợp 3 layers)
# ─────────────────────────────────────────────
class HybridRecommendationEngine:
    """Kết hợp 3 layer với trọng số có thể điều chỉnh hoặc dùng mô hình mạng Nơ-ron."""

    WEIGHT_SKILL_GAP    = 0.45
    WEIGHT_CONTENT      = 0.35
    WEIGHT_COLLABORATIVE = 0.20

    def __init__(self):
        self.skill_gap_layer   = SkillGapAnalyzer()
        self.content_layer     = ContentBasedFilter()
        self.collab_layer      = CollaborativeFilter()

    @staticmethod
    def _normalize(scores: Dict[int, float]) -> Dict[int, float]:
        if not scores:
            return {}
        max_val = max(scores.values(), default=0)
        if max_val == 0:
            return scores
        return {k: v / max_val for k, v in scores.items()}

    def recommend(
        self,
        user_profile: Dict,
        skill_scores: Dict[str, Optional[float]],
        available_courses: List[Dict],
        company_enrollments: List[Dict],
        user_enrolled_ids: List[int],
        top_n: int = 6,
    ) -> Dict:
        """Trả về dict gồm danh sách gợi ý + skill gaps."""
        if not available_courses:
            return {"recommendations": [], "skill_gaps": []}

        # Chạy 3 layer
        gap_raw    = self.skill_gap_layer.analyze(skill_scores, available_courses)
        content_raw = self.content_layer.compute_scores(user_profile, available_courses)
        collab_raw  = self.collab_layer.compute_scores(
            user_profile.get("id", -1),
            user_enrolled_ids,
            company_enrollments,
            available_courses,
        )

        # Normalize từng layer
        gap_n    = self._normalize(gap_raw)
        content_n = self._normalize(content_raw)
        collab_n  = self._normalize(collab_raw)

        # Thử huấn luyện và sử dụng Neural MLP
        neural_recommender = NeuralHybridRecommender()
        neural_scores = neural_recommender.fit_and_predict(
            courses=available_courses,
            user_enrolled_ids=user_enrolled_ids,
            gap_scores=gap_n,
            content_scores=content_n,
            collab_scores=collab_n
        )

        course_map = {c["id"]: c for c in available_courses}
        final_scores: Dict[int, float] = {}
        used_neural = False
        blend_lambda = 0.15 # 15% blending from baseline to maintain ranking stability

        if neural_scores is not None:
            # Soft Neural Blending (Ensemble)
            for cid in course_map:
                baseline_score = (
                    self.WEIGHT_SKILL_GAP    * gap_n.get(cid, 0)
                    + self.WEIGHT_CONTENT    * content_n.get(cid, 0)
                    + self.WEIGHT_COLLABORATIVE * collab_n.get(cid, 0)
                )
                final_scores[cid] = (1.0 - blend_lambda) * neural_scores.get(cid, 0.0) + blend_lambda * baseline_score
            used_neural = True
        else:
            # Fallback về công thức trung bình có trọng số toán học
            for cid in course_map:
                final_scores[cid] = (
                    self.WEIGHT_SKILL_GAP    * gap_n.get(cid, 0)
                    + self.WEIGHT_CONTENT    * content_n.get(cid, 0)
                    + self.WEIGHT_COLLABORATIVE * collab_n.get(cid, 0)
                )

        ranked = sorted(final_scores.items(), key=lambda x: x[1], reverse=True)
        # Loại bỏ các khóa học người dùng đã đăng ký trước khi trả về kết quả gợi ý
        ranked = [r for r in ranked if r[0] not in user_enrolled_ids][:top_n]

        # Build kết quả có lý do cụ thể
        recommendations = []
        for cid, score in ranked:
            if score == 0:
                continue
            course = course_map[cid]
            reasons = self._build_reasons(cid, course, skill_scores, gap_n, content_n, collab_n)
            badge   = self._pick_badge(cid, gap_n, content_n, collab_n)

            recommendations.append({
                "id": cid,
                "title":       course.get("title", ""),
                "description": course.get("description", ""),
                "imageUrl":    course.get("imageUrl", ""),
                "level":       course.get("level", ""),
                "category":    course.get("category", ""),
                "match_score": round(score * 100, 1),
                "badge":       badge,
                "reasons":     reasons,
                "layer_scores": {
                    "skill_gap":    round(gap_n.get(cid, 0) * 100, 1),
                    "content":      round(content_n.get(cid, 0) * 100, 1),
                    "collaborative": round(collab_n.get(cid, 0) * 100, 1),
                },
                "used_neural_model": used_neural
            })

        skill_gaps = self.skill_gap_layer.get_skill_gaps(skill_scores)
        return {"recommendations": recommendations, "skill_gaps": skill_gaps}

    def _build_reasons(self, cid, course, skill_scores, gap_n, content_n, collab_n) -> List[str]:
        reasons = []
        cat = course.get("category", "lĩnh vực này")
        if gap_n.get(cid, 0) > 0.3:
            score = skill_scores.get(course.get("category", ""), None)
            if score is None:
                reasons.append(f"Bạn chưa từng học kỹ năng '{cat}'")
            else:
                reasons.append(f"Điểm kỹ năng '{cat}' cần cải thiện ({score:.0f}/100)")
        if content_n.get(cid, 0) > 0.2:
            reasons.append("Phù hợp với sở thích & mục tiêu của bạn")
        if collab_n.get(cid, 0) > 0.2:
            reasons.append("Đồng nghiệp có kết quả tốt cũng đang học")
        if not reasons:
            reasons.append("Phù hợp với trình độ hiện tại của bạn")
        return reasons

    def _pick_badge(self, cid, gap_n, content_n, collab_n) -> str:
        if gap_n.get(cid, 0) > 0.4:
            return "Bù kỹ năng yếu"
        if content_n.get(cid, 0) > 0.3:
            return "Phù hợp sở thích"
        if collab_n.get(cid, 0) > 0.3:
            return "Học cùng đồng nghiệp"
        return "Gợi ý cho bạn"
