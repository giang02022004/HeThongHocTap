package com.creativequiz.services;

import com.creativequiz.models.*;
import com.creativequiz.payload.request.CourseRequest;
import com.creativequiz.dto.CourseSummaryDTO;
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

    // AIServiceClient: Gọi Python AI Service (TF-IDF + Ollama)
    @Autowired
    private AIServiceClient aiClient;


    @Autowired
    private UserRepository userRepository;

    @Autowired
    private EnrollmentRepository enrollmentRepository;

    public List<Course> getAllActiveCourses() {
        return courseRepository.findAllActive();
    }

    public org.springframework.data.domain.Page<Course> getPaginatedActiveCourses(Long companyId, Long categoryId, List<Long> categoryIds, int page, int size) {
        org.springframework.data.domain.Pageable pageable = org.springframework.data.domain.PageRequest.of(page, size);
        if (categoryId != null) {
            return courseRepository.findAllAvailableByCategoryId(companyId, categoryId, pageable);
        } else if (categoryIds != null && !categoryIds.isEmpty()) {
            return courseRepository.findAllAvailableByCategoryIdIn(companyId, categoryIds, pageable);
        }
        return courseRepository.findAllAvailable(companyId, pageable);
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

        // Lọc những khóa học phù hợp với công ty và chưa đăng ký
        Long companyId = user.getCompany() != null ? user.getCompany().getId() : null;
        List<Course> availableCourses = getAvailableCoursesForUser(companyId).stream()
                .filter(c -> c.getStatus() == null || !c.getStatus().equals("deleted"))
                .filter(c -> !enrolledCourseIds.contains(c.getId()))
                .collect(java.util.stream.Collectors.toList());

        // ============================================================
        // BƯỚC 1: Gọi Python AI Service (TF-IDF + Ollama)
        // ============================================================
        try {
            List<Course> physicalCourses = availableCourses;

            List<CourseSummaryDTO> courses = physicalCourses.stream()
                .map(c -> new CourseSummaryDTO(c.getId(), c.getTitle(), c.getDescription(), c.getLevel(), c.getImageUrl()))
                .collect(java.util.stream.Collectors.toList());

            String performanceSummary = ""; // Có thể nạp từ ProgressService nếu cần
            
            Map<String, Object> aiResult = aiClient.getRecommendations(user, courses, performanceSummary);
            
            if (aiResult != null && aiResult.containsKey("recommended_ids")) {
                Object idsObj = aiResult.get("recommended_ids");
                java.util.List<?> rawIds = (idsObj instanceof java.util.List) ? (java.util.List<?>) idsObj : new java.util.ArrayList<>();
                
                // Chuyển sang Set<String> để so sánh an toàn (tránh lỗi Integer vs Long)
                java.util.Set<String> recIdStrings = rawIds.stream()
                    .map(String::valueOf)
                    .collect(java.util.stream.Collectors.toSet());

                String reason = (String) aiResult.get("reason");
                
                return physicalCourses.stream()
                        .filter(c -> recIdStrings.contains(String.valueOf(c.getId())))
                        .map(c -> {
                            Map<String, Object> row = new HashMap<>();
                            row.put("course", c);
                            row.put("aiReason", reason);
                            return row;
                        })
                        .collect(java.util.stream.Collectors.toList());
            }
        } catch (Exception e) {
            System.err.println("[CourseService] Lỗi gọi AI Service: " + e.getMessage());
        }

        // ============================================================
        // BƯỚC 2 (Fallback): AI lỗi hoặc không có gợi ý
        // → Đưa ra các khóa học phổ biến nhất
        // ============================================================
        // availableCourses đã được lọc ở trên, không cần khai báo lại
        return availableCourses.stream()
                .limit(3)
                .map(c -> {
                    Map<String, Object> row = new HashMap<>();
                    row.put("course", c);
                    row.put("aiReason", "Khóa học phù hợp nhất cho bạn");
                    return row;
                })
                .collect(java.util.stream.Collectors.toList());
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
        khoaHoc.setRequireFaceVerification(
            yeuCau.getRequireFaceVerification() != null ? yeuCau.getRequireFaceVerification() : false
        );

        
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
