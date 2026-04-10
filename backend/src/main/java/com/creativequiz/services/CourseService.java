package com.creativequiz.services;

import com.creativequiz.models.*;
import com.creativequiz.payload.request.CourseRequest;
import com.creativequiz.repository.CourseRepository;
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

    @Autowired
    private AiService aiService;
    
    @Autowired
    private com.creativequiz.repository.UserRepository userRepository;

    public List<Course> getAllActiveCourses() {
        return courseRepository.findAllActive();
    }

    public Optional<Course> getCourseById(Long id) {
        return courseRepository.findById(id);
    }

    /**
     * Gợi ý khóa học thông minh sử dụng Gemini AI dựa trên Sở thích, Trình độ và Cấp độ
     */
    public List<Map<String, Object>> getAiRecommendedCourses(Long userId) {
        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isEmpty()) return List.of();
        
        User user = userOpt.get();
        List<Course> allCourses = courseRepository.findAllActive();
        
        // Tạo chuỗi tóm tắt danh sách khóa học để gửi cho AI
        StringBuilder courseSummary = new StringBuilder();
        for (Course c : allCourses) {
            courseSummary.append(String.format("ID: %d, Tên: %s, Mô tả: %s, Cấp độ: %s\n", 
                                c.getId(), c.getTitle(), c.getDescription(), c.getLevel()));
        }

        // Gọi AI để lấy danh sách gợi ý
        String aiResultJson = aiService.recommendCourses(
                user.getInterests() != null ? user.getInterests() : "Chưa có",
                user.getSkills() != null ? user.getSkills() : "Người mới",
                user.getLevel() != null ? user.getLevel() : "Cơ bản",
                courseSummary.toString()
        );

        List<Map<String, Object>> recommendations = new ArrayList<>();
        try {
            com.fasterxml.jackson.databind.ObjectMapper mapper = new com.fasterxml.jackson.databind.ObjectMapper();
            List<Map<String, Object>> aiParsed = mapper.readValue(aiResultJson, new com.fasterxml.jackson.core.type.TypeReference<List<Map<String, Object>>>() {});
            
            for (Map<String, Object> item : aiParsed) {
                Long courseId = Long.valueOf(item.get("courseId").toString());
                String reason = item.get("reason").toString();
                
                Optional<Course> course = courseRepository.findById(courseId);
                if (course.isPresent()) {
                    Map<String, Object> resultItem = new HashMap<>();
                    resultItem.put("course", course.get());
                    resultItem.put("aiReason", reason);
                    recommendations.add(resultItem);
                }
            }
        } catch (Exception e) {
            System.err.println("Lỗi gợi ý AI: " + e.getMessage());
        }
        
        return recommendations;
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
            khoaHoc.setStatus("deleted");
            courseRepository.save(khoaHoc);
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

        List<Lesson> lessonsMoi = new ArrayList<>();
        if (yeuCau.getLessons() != null) {
            for (CourseRequest.LessonRequest baiHocYeuCau : yeuCau.getLessons()) {
                Lesson baiHocMoi = new Lesson();
                baiHocMoi.setTitle(baiHocYeuCau.getTitle());
                baiHocMoi.setContent(baiHocYeuCau.getReadingText());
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
