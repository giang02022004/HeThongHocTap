package com.creativequiz.services;

import com.creativequiz.models.*;
import com.creativequiz.payload.request.CourseRequest;
import com.creativequiz.repository.CourseRepository;
import com.creativequiz.repository.UserRepository;
import com.creativequiz.repository.EnrollmentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.Map;
import java.util.HashMap;
import java.util.ArrayList;

@Service
public class CourseService {

    @Autowired
    private CourseRepository courseRepository;

    // Giữ lại AiService để sử dụng các chức năng khác (tóm tắt, tạo câu hỏi...)
    @Autowired
    private AiService aiService;

    // OllamaService: Gọi AI chạy nội bộ trên máy (Llama 3) — miễn phí, không giới hạn quota
    @Autowired
    private OllamaService ollamaService;


    @Autowired
    private UserRepository userRepository;

    @Autowired
    private EnrollmentRepository enrollmentRepository;

    public List<Course> getAllActiveCourses() {
        return courseRepository.findAllActive();
    }

    public org.springframework.data.domain.Page<Course> getPaginatedActiveCourses(Long categoryId, int page, int size) {
        org.springframework.data.domain.Pageable pageable = org.springframework.data.domain.PageRequest.of(page, size);
        if (categoryId != null) {
            // Cần thêm phương thức này vào Repository
            return courseRepository.findAllByCategoryIdAndActive(categoryId, pageable);
        }
        return courseRepository.findAllActive(pageable);
    }

    /**
     * Lấy danh sách khóa học phù hợp với user:
     * - B2C (companyId = null): chỉ thấy khóa public
     * - B2B (có companyId): thấy khóa public + khóa private của công ty mình
     */
    public List<Course> getAvailableCoursesForUser(Long companyId) {
        if (companyId == null) {
            return courseRepository.findAllActive(); // chỉ public
        }
        return courseRepository.findAvailableForCompany(companyId);
    }

    @Transactional(readOnly = true)
    public Optional<Course> getCourseById(Long id) {
        Optional<Course> course = courseRepository.findById(id);
        if (course.isPresent()) {
            // Khởi tạo các collection LAZY để tránh lỗi không nạp được video/tài liệu ở Frontend
            Course c = course.get();
            c.getLessons().forEach(lesson -> {
                lesson.getVideos().size(); // Trigger load video list
                lesson.getReadingContents().size(); // Trigger load reading content
            });
            // Khởi tạo Quiz và câu hỏi
            c.getQuizzes().forEach(quiz -> {
                quiz.getQuestions().forEach(q -> q.getOptions().size());
            });
        }
        return course;
    }

    /**
     * Gợi ý khóa học thông minh:
     * 1. Ưu tiên dùng Ollama (Llama 3 — AI chạy nội bộ, offline, miễn phí).
     * 2. Nếu Ollama không chạy → fallback sang các khóa phổ biến nhất.
     *
     * Kết quả trả về có cấu trúc { course, aiReason } — giữ nguyên để Frontend không cần thay đổi.
     */
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getAiRecommendedCourses(Long userId) {
        // Kiểm tra người dùng tồn tại
        Optional<com.creativequiz.models.User> userOpt = userRepository.findById(userId);
        if (userOpt.isEmpty()) return List.of();

        com.creativequiz.models.User user = userOpt.get();
        List<Course> allCourses = courseRepository.findAllActive();

        // Lấy danh sách ID các khóa học đã đăng ký
        java.util.Set<Long> enrolledCourseIds = new java.util.HashSet<>();
        enrollmentRepository.findByUserId(userId).forEach(en -> {
            enrolledCourseIds.add(en.getCourse().getId());
        });

        // Lọc những khóa học chưa đăng ký
        List<Course> availableCourses = allCourses.stream()
                .filter(c -> !enrolledCourseIds.contains(c.getId()))
                .collect(java.util.stream.Collectors.toList());

        // ============================================================
        // BƯỚC 1: Thử dùng Ollama (AI nội bộ) trước
        // ============================================================
        if (ollamaService.isRunning()) {
            // Tạo tóm tắt danh sách khóa học để gửi cho AI (chỉ gửi khóa chưa học)
            StringBuilder courseSummary = new StringBuilder();
            for (Course c : availableCourses) {
                courseSummary.append(String.format(
                        "ID: %d | Tên: %s | Mô tả: %s | Cấp độ: %s\n",
                        c.getId(), c.getTitle(), c.getDescription(), c.getLevel()));
            }

            // Gọi Ollama để lấy gợi ý
            String ollamaJson = ollamaService.recommendCourses(
                    user.getInterests() != null ? user.getInterests() : "Chưa có",
                    user.getSkills() != null ? user.getSkills() : "Người mới bắt đầu",
                    user.getLevel() != null ? user.getLevel() : "Cơ bản",
                    courseSummary.toString()
            );

            // Parse kết quả JSON từ Ollama, chỉ đối soát với availableCourses để chặn tuyệt đối khóa đã học
            List<Map<String, Object>> ketQua = parseOllamaResult(ollamaJson, availableCourses);
            if (!ketQua.isEmpty()) {
                return ketQua; // Trả về kết quả từ Ollama nếu thành công
            }
        }

        // ============================================================
        // BƯỚC 2 (Fallback): Ollama không chạy hoặc trả về lỗi
        // → Đưa ra các khóa học phổ biến nhất (Nhiều người đăng ký nhất)
        // ============================================================
        System.out.println("[CourseService] Ollama không phản hồi hoặc lỗi, chuyển sang Gợi ý phổ biến...");
        
        java.util.Map<Long, Integer> enrollCounts = new java.util.HashMap<>();
        enrollmentRepository.findAll().forEach(en -> {
            if (en.getCourse() != null) {
                enrollCounts.merge(en.getCourse().getId(), 1, Integer::sum);
            }
        });

        return availableCourses.stream()
                .sorted((c1, c2) -> enrollCounts.getOrDefault(c2.getId(), 0)
                        .compareTo(enrollCounts.getOrDefault(c1.getId(), 0)))
                .limit(3)
                .map(c -> {
                    Map<String, Object> row = new HashMap<>();
                    row.put("course", c);
                    int count = enrollCounts.getOrDefault(c.getId(), 0);
                    row.put("aiReason", count > 0 ? "Phổ biến: Được " + count + " học viên khác lựa chọn" : "Khóa học nổi bật mới nhất");
                    return row;
                })
                .collect(java.util.stream.Collectors.toList());
    }

    /**
     * Parse chuỗi JSON từ Ollama thành danh sách kết quả gợi ý.
     * Trích xuất courseId và reason, sau đó tìm Course tương ứng trong DB.
     *
     * @param json       Chuỗi JSON trả về từ Ollama
     * @param allCourses Danh sách tất cả khóa học (để tra cứu)
     * @return Danh sách Map { course, aiReason }
     */
    private List<Map<String, Object>> parseOllamaResult(String json, List<Course> allCourses) {
        List<Map<String, Object>> ketQua = new ArrayList<>();
        try {
            // Tìm đoạn JSON hợp lệ trong response (để phòng AI thêm văn bản thừa)
            int start = json.indexOf('[');
            int end = json.lastIndexOf(']');
            if (start == -1 || end == -1 || end <= start) return ketQua;
            String cleanJson = json.substring(start, end + 1);

            // Parse JSON bằng Jackson
            com.fasterxml.jackson.databind.ObjectMapper mapper = new com.fasterxml.jackson.databind.ObjectMapper();
            List<Map<String, Object>> parsed = mapper.readValue(cleanJson,
                    new com.fasterxml.jackson.core.type.TypeReference<List<Map<String, Object>>>() {});

            // Dùng Set để ngăn ngừa AI trả về cùng 1 khóa học nhiều lần
            java.util.Set<Long> seenIds = new java.util.HashSet<>();

            // Ghép courseId với đối tượng Course thực từ database
            for (Map<String, Object> item : parsed) {
                if (item.get("courseId") == null) continue;
                Long courseId = Long.valueOf(item.get("courseId").toString());
                
                // Nếu khóa học này đã được thêm vào kết quả rồi thì bỏ qua
                if (!seenIds.add(courseId)) continue;
                
                String reason = item.getOrDefault("reason", "Phù hợp với hồ sơ của bạn").toString();

                // Tìm course trong danh sách (tránh gọi DB thêm lần nữa)
                allCourses.stream()
                        .filter(c -> c.getId().equals(courseId))
                        .findFirst()
                        .ifPresent(course -> {
                            Map<String, Object> row = new HashMap<>();
                            row.put("course", course);
                            row.put("aiReason", reason);
                            ketQua.add(row);
                        });
            }
        } catch (Exception e) {
            System.err.println("[CourseService] Lỗi parse JSON từ Ollama: " + e.getMessage());
        }
        return ketQua;
    }

    @Transactional
    public void updateProfileForTesting(Long userId) {
        userRepository.findById(userId).ifPresent(user -> {
            user.setInterests("An toàn lao động, Cơ khí, Hàn, Tiết kiệm điện năng");
            user.setSkills("Đã tốt nghiệp sơ cấp nghề, Thợ bậc 2, Biết đọc bản vẽ kỹ thuật cơ bản");
            user.setLevel("Cơ bản");
            userRepository.save(user);
        });
    }

    @Transactional
    public void createCourse(CourseRequest yeuCau) {
        Course khoaHocMoi = new Course();
        capNhatDuLieuKhoaHoc(khoaHocMoi, yeuCau);
        courseRepository.save(khoaHocMoi);
    }

    @Transactional
    public boolean updateCourse(Long id, CourseRequest yeuCau) {
        return courseRepository.findById(id).map(khoaHocHienTai -> {
            // Clear existing nested entities to avoid orphans/duplicates
            khoaHocHienTai.getLessons().clear();
            khoaHocHienTai.getQuizzes().clear();
            
            capNhatDuLieuKhoaHoc(khoaHocHienTai, yeuCau);
            
            courseRepository.save(khoaHocHienTai);
            return true;
        }).orElse(false);
    }

    @Transactional
    public boolean softDeleteCourse(Long id) {
        return courseRepository.findById(id).map(khoaHoc -> {
            // Bước 1: Xóa toàn bộ enrollment của khóa học này
            // (User đang học sẽ không còn bị mắc kẹt trong khóa đã xóa)
            int enrollmentCount = enrollmentRepository.findByCourseId(id).size();
            enrollmentRepository.deleteByCourseId(id);

            // Bước 2: Đánh dấu soft-delete
            khoaHoc.setStatus("deleted");
            courseRepository.save(khoaHoc);

            if (enrollmentCount > 0) {
                System.out.println("[CourseService] Soft-deleted course " + id +
                    ", removed " + enrollmentCount + " enrollment(s).");
            }
            return true;
        }).orElse(false);
    }

    // Mapper helper
    private void capNhatDuLieuKhoaHoc(Course khoaHoc, CourseRequest yeuCau) {
        khoaHoc.setTitle(yeuCau.getTitle());
        khoaHoc.setDescription(yeuCau.getDescription());
        khoaHoc.setImageUrl(yeuCau.getImageUrl());
        khoaHoc.setLevel(yeuCau.getLevel());
        
        if (yeuCau.getCategoryId() != null) {
            Category danhMuc = new Category();
            danhMuc.setId(yeuCau.getCategoryId());
            khoaHoc.setCategory(danhMuc);
        } else {
            khoaHoc.setCategory(null);
        }

        Long companyId = com.creativequiz.security.SecurityUtils.getCurrentCompanyId();
        if (companyId != null) {
            Company comp = new Company();
            comp.setId(companyId);
            khoaHoc.setCompany(comp);
            khoaHoc.setIsPrivate(true);
        }

        List<Lesson> lessonsMoi = new ArrayList<>();
        if (yeuCau.getLessons() != null) {
            for (CourseRequest.LessonRequest baiHocYeuCau : yeuCau.getLessons()) {
                Lesson baiHocMoi = new Lesson();
                baiHocMoi.setTitle(baiHocYeuCau.getTitle());
                // Ưu tiên lấy từ content (mới) nếu có, fallback về readingText (cũ)
                String lessonContent = (baiHocYeuCau.getContent() != null && !baiHocYeuCau.getContent().isEmpty()) 
                                      ? baiHocYeuCau.getContent() 
                                      : baiHocYeuCau.getReadingText();
                baiHocMoi.setContent(lessonContent);
                baiHocMoi.setCourse(khoaHoc);
                baiHocMoi.setOrderIndex(lessonsMoi.size());

                if (baiHocYeuCau.getVideoUrl() != null && !baiHocYeuCau.getVideoUrl().isEmpty()) {
                    VideoLesson video = new VideoLesson();
                    video.setUrl(baiHocYeuCau.getVideoUrl());
                    video.setTitle("Video: " + baiHocYeuCau.getTitle());
                    video.setLesson(baiHocMoi);
                    baiHocMoi.getVideos().add(video);
                }

                if (baiHocYeuCau.getInfographicUrl() != null && !baiHocYeuCau.getInfographicUrl().isEmpty()) {
                    ReadingContent read = new ReadingContent();
                    read.setContent(baiHocYeuCau.getInfographicUrl());
                    read.setLesson(baiHocMoi);
                    baiHocMoi.getReadingContents().add(read);
                }

                khoaHoc.getLessons().add(baiHocMoi);
                lessonsMoi.add(baiHocMoi);
            }
        }

        if (yeuCau.getQuizzes() != null) {
            for (CourseRequest.QuizRequest boQuizYeuCau : yeuCau.getQuizzes()) {
                Quiz boQuizMoi = new Quiz();
                boQuizMoi.setTitle(boQuizYeuCau.getTitle());
                boQuizMoi.setCourse(khoaHoc);

                if (boQuizYeuCau.getQuestions() != null) {
                    for (CourseRequest.QuestionRequest cauHoiYeuCau : boQuizYeuCau.getQuestions()) {
                        Question cauHoiMoi = new Question();
                        cauHoiMoi.setText(cauHoiYeuCau.getText());
                        cauHoiMoi.setDifficulty(cauHoiYeuCau.getDifficulty());
                        cauHoiMoi.setType(cauHoiYeuCau.getType() != null ? cauHoiYeuCau.getType() : "SINGLE_CHOICE");
                        cauHoiMoi.setQuiz(boQuizMoi);

                        // Liên kết câu hỏi với bài học dựa trên lessonIndex
                        if (cauHoiYeuCau.getLessonIndex() != null && cauHoiYeuCau.getLessonIndex() < lessonsMoi.size()) {
                            cauHoiMoi.setLesson(lessonsMoi.get(cauHoiYeuCau.getLessonIndex()));
                        }

                        if (cauHoiYeuCau.getOptions() != null) {
                            for (CourseRequest.AnswerRequest dapAnYeuCau : cauHoiYeuCau.getOptions()) {
                                Answer dapAnMoi = new Answer();
                                dapAnMoi.setText(dapAnYeuCau.getText());
                                dapAnMoi.setIsCorrect(dapAnYeuCau.getIsCorrect());
                                dapAnMoi.setExplanation(dapAnYeuCau.getExplanation());
                                dapAnMoi.setQuestion(cauHoiMoi);
                                cauHoiMoi.getOptions().add(dapAnMoi);
                            }
                        }
                        boQuizMoi.getQuestions().add(cauHoiMoi);
                    }
                }
                khoaHoc.getQuizzes().add(boQuizMoi);
            }
        }
    }
}
