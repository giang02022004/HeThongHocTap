package com.creativequiz.controllers;

import com.creativequiz.models.AiChatMessage;
import com.creativequiz.models.Lesson;
import com.creativequiz.models.Course;
import com.creativequiz.models.User;
import com.creativequiz.dto.CourseSummaryDTO;
import com.creativequiz.repository.AiChatMessageRepository;
import com.creativequiz.repository.EnrollmentRepository;
import com.creativequiz.repository.LessonRepository;
import com.creativequiz.repository.UserRepository;
import com.creativequiz.services.AIServiceClient;
import com.creativequiz.services.AiService;
import com.creativequiz.services.CourseService;
import com.creativequiz.security.SecurityUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.sql.Timestamp;
import java.util.*;
import java.util.stream.Collectors;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.core.type.TypeReference;
import org.springframework.transaction.annotation.Transactional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

@RestController
@RequestMapping("/api/ai")
@Transactional
public class AiController {

    private static final Logger logger = LoggerFactory.getLogger(AiController.class);

    @Autowired
    private AIServiceClient aiClient;

    @Autowired
    private AiService aiService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CourseService courseService;

    @Autowired
    private LessonRepository lessonRepository;

    @Autowired
    private AiChatMessageRepository chatMessageRepository;

    @Autowired
    private EnrollmentRepository enrollmentRepository;

    @Autowired
    private com.creativequiz.services.RecommendationService recommendationService;

    @Autowired
    private com.creativequiz.repository.CourseRepository courseRepository;

    @Autowired
    private com.creativequiz.services.ProgressService progressService;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @GetMapping("/roadmap")
    public ResponseEntity<?> getMyRoadmap() {
        Long currentUserId = SecurityUtils.getCurrentUserId();
        if (currentUserId == null) return ResponseEntity.status(401).body("Chưa đăng nhập!");

        Optional<User> userOpt = userRepository.findById(currentUserId);
        if (userOpt.isEmpty()) return ResponseEntity.notFound().build();
        User user = userOpt.get();

        // 1. Kiểm tra cache trong DB
        if (user.getAiRoadmap() != null && !user.getAiRoadmap().isEmpty()) {
            try {
                // Thử parse linh hoạt (có thể là Map hoặc List)
                Object cachedData = objectMapper.readValue(user.getAiRoadmap(), Object.class);
                if (cachedData instanceof Map) {
                    return ResponseEntity.ok(cachedData);
                } else if (cachedData instanceof List) {
                    // Nếu là list cũ, bọc lại cho đúng chuẩn mới
                    Map<String, Object> wrapped = new HashMap<>();
                    wrapped.put("roadmap", cachedData);
                    return ResponseEntity.ok(wrapped);
                }
            } catch (Exception e) {
                logger.warn("Cache roadmap parse error, regenerating...");
            }
        }

        // 2. Nếu chưa có hoặc lỗi, gọi AI mới
        return generateAndSaveRoadmap(user);
    }

    @PostMapping("/roadmap/refresh")
    public ResponseEntity<?> refreshRoadmap() {
        Long currentUserId = SecurityUtils.getCurrentUserId();
        if (currentUserId == null) return ResponseEntity.status(401).body("Chưa đăng nhập!");

        Optional<User> userOpt = userRepository.findById(currentUserId);
        if (userOpt.isEmpty()) return ResponseEntity.notFound().build();
        User user = userOpt.get();

        return generateAndSaveRoadmap(user);
    }

    private ResponseEntity<?> generateAndSaveRoadmap(User user) {
        try {
            // Lấy companyId để lọc khóa học phù hợp với user
            Long companyId = com.creativequiz.security.SecurityUtils.getCurrentCompanyId();

            // Lấy danh sách ID các khóa học đã đăng ký để loại trừ
            Set<Long> enrolledIds = enrollmentRepository.findByUserId(user.getId()).stream()
                .map(en -> en.getCourse().getId())
                .collect(Collectors.toSet());

            // Chỉ gợi ý khóa học user có quyền truy cập (public + private của công ty mình)
            List<Course> physicalCourses = courseService.getAvailableCoursesForUser(companyId).stream()
                .filter(c -> c.getStatus() == null || !c.getStatus().equals("deleted"))
                .filter(c -> !enrolledIds.contains(c.getId()))
                .collect(Collectors.toList());

            List<CourseSummaryDTO> courses = physicalCourses.stream()
                .map(c -> new CourseSummaryDTO(c.getId(), c.getTitle(), "", c.getLevel(), ""))
                .collect(Collectors.toList());
                
            String performanceSummary = progressService.getPerformanceSummary(user.getId());
            logger.info("Calling AI Roadmap with {} courses and summary length: {}", courses.size(), performanceSummary.length());
            Map<String, Object> roadmap = aiClient.getRoadmap(user, courses, performanceSummary);
            logger.info("AI Roadmap response received: {}", roadmap != null ? "YES" : "NULL");
            
            if (roadmap != null && !roadmap.containsKey("error")) {
                // Ánh xạ ID sang đối tượng Course đầy đủ để Frontend hiển thị luôn
                if (roadmap.get("roadmap") instanceof List) {
                    List<Map<String, Object>> weeks = (List<Map<String, Object>>) roadmap.get("roadmap");
                    for (Map<String, Object> week : weeks) {
                        if (week.containsKey("course_ids")) {
                            List<?> ids = (List<?>) week.get("course_ids");
                            List<Map<String, Object>> resolvedCourses = new ArrayList<>();
                            for (Object idObj : ids) {
                                try {
                                    Long cid = Long.valueOf(idObj.toString());
                                    courseRepository.findById(cid).ifPresent(c -> {
                                        Map<String, Object> cMap = new HashMap<>();
                                        cMap.put("id", c.getId());
                                        cMap.put("title", c.getTitle());
                                        cMap.put("imageUrl", c.getImageUrl());
                                        cMap.put("level", c.getLevel());
                                        resolvedCourses.add(cMap);
                                    });
                                } catch (Exception e) {
                                    logger.warn("Could not resolve course ID: {}", idObj);
                                }
                            }
                            week.put("resolvedCourses", resolvedCourses);
                        }
                    }
                }

                // CHỈ LƯU VÀO DATABASE NẾU LỘ TRÌNH CÓ DỮ LIỆU THẬT
                boolean hasData = false;
                if (roadmap.get("roadmap") instanceof List) {
                    List<?> list = (List<?>) roadmap.get("roadmap");
                    if (!list.isEmpty()) hasData = true;
                }

                if (hasData) {
                    logger.info("Saving new AI roadmap for user ID: {}", user.getId());
                    user.setAiRoadmap(objectMapper.writeValueAsString(roadmap));
                    userRepository.save(user);
                    logger.info("Successfully saved roadmap for user ID: {}", user.getId());
                }
            }
            
            return ResponseEntity.ok(roadmap);
        } catch (Exception e) {
            Map<String, Object> error = new HashMap<>();
            error.put("error", "Lỗi khi tạo lộ trình: " + e.getMessage());
            return ResponseEntity.internalServerError().body(error);
        }
    }

    @GetMapping("/recommendations")
    public ResponseEntity<?> getRecommendations() {
        Long currentUserId = SecurityUtils.getCurrentUserId();
        if (currentUserId == null) return ResponseEntity.status(401).body("Chưa đăng nhập!");

        Map<String, Object> result = recommendationService.getSmartRecommendations(currentUserId);
        return ResponseEntity.ok(result);
    }

    @PostMapping("/vision")
    public ResponseEntity<?> analyzeImageWithVision(@RequestBody Map<String, String> payload) {
        String prompt = payload.get("prompt");
        String imageBase64 = payload.get("image"); // frontend sends base64 without prefix

        if (prompt == null || imageBase64 == null) {
            return ResponseEntity.badRequest().body("Thiếu prompt hoặc ảnh!");
        }

        // Nếu chuỗi base64 có chứa prefix (data:image/png;base64,), hãy xóa nó
        if (imageBase64.contains(",")) {
            imageBase64 = imageBase64.split(",")[1];
        }

        return ResponseEntity.ok(aiClient.getVisionAnalysis(prompt, imageBase64));
    }

    @GetMapping("/history")
    public ResponseEntity<?> getChatHistory() {
        Long currentUserId = SecurityUtils.getCurrentUserId();
        if (currentUserId == null) return ResponseEntity.status(401).body("Chưa đăng nhập!");

        List<AiChatMessage> history = chatMessageRepository.findByUserIdOrderByCreatedAtAsc(currentUserId);
        
        List<Map<String, String>> response = history.stream().map(msg -> {
            Map<String, String> m = new HashMap<>();
            m.put("role", msg.getRole());
            m.put("content", msg.getContent());
            return m;
        }).collect(Collectors.toList());

        return ResponseEntity.ok(response);
    }

    @PostMapping("/chat")
    public ResponseEntity<?> chat(@RequestBody Map<String, Object> payload) {
        Long currentUserId = SecurityUtils.getCurrentUserId();
        if (currentUserId == null) return ResponseEntity.status(401).body("Chưa đăng nhập!");

        Optional<User> userOpt = userRepository.findById(currentUserId);
        if (userOpt.isEmpty()) return ResponseEntity.notFound().build();
        User user = userOpt.get();

        String message = (String) payload.get("message");
        Object lessonIdObj = payload.get("lessonId");
        Long lessonId = null;
        if (lessonIdObj != null) {
            try {
                lessonId = Long.valueOf(lessonIdObj.toString());
            } catch (Exception e) {}
        }

        // 1. Lưu tin nhắn của User
        AiChatMessage userMsg = new AiChatMessage(user, "user", message);
        chatMessageRepository.save(userMsg);

        // 2. Lấy 10 tin nhắn gần nhất làm ngữ cảnh
        Timestamp oneDayAgo = new Timestamp(System.currentTimeMillis() - 24 * 60 * 60 * 1000);
        List<AiChatMessage> contextHistory = chatMessageRepository.findRecentMessages(currentUserId, oneDayAgo, PageRequest.of(0, 10));
        contextHistory = new ArrayList<>(contextHistory);
        contextHistory.sort(Comparator.comparing(AiChatMessage::getCreatedAt));

        // 3. Lấy ngữ cảnh bài học
        String lessonContext = "";
        if (lessonId != null) {
            Optional<Lesson> lesson = lessonRepository.findById(lessonId);
            if (lesson.isPresent()) {
                lessonContext = "Bài học: " + lesson.get().getTitle() + "\nNội dung: " + lesson.get().getContent();
            }
        }

        // 4. Lấy danh sách khóa học khả dụng để NLP RAG trong Python gợi ý
        Long companyId = SecurityUtils.getCurrentCompanyId();
        List<Map<String, Object>> availableCourses = new ArrayList<>();
        try {
            courseService.getAvailableCoursesForUser(companyId).forEach(c -> {
                if (c.getStatus() == null || !c.getStatus().equals("deleted")) {
                    Map<String, Object> cmap = new HashMap<>();
                    cmap.put("id", c.getId());
                    cmap.put("title", c.getTitle());
                    cmap.put("description", c.getDescription());
                    cmap.put("category", c.getCategory() != null ? c.getCategory().getName() : "");
                    cmap.put("imageUrl", c.getImageUrl());
                    availableCourses.add(cmap);
                }
            });
        } catch (Exception e) {}

        // 5. Gọi AI Service (Sử dụng Ollama thay vì Gemini)
        Map<String, Object> aiResponseMap = aiClient.chatWithOllama(message, lessonContext, availableCourses);
        String aiResponse = "Xin lỗi, tôi đang bận một chút.";
        if (aiResponseMap != null && aiResponseMap.containsKey("response")) {
            aiResponse = (String) aiResponseMap.get("response");
        }

        // 5. Lưu phản hồi của AI
        AiChatMessage assistantMsg = new AiChatMessage(user, "assistant", aiResponse);
        chatMessageRepository.save(assistantMsg);

        return ResponseEntity.ok(aiResponseMap != null ? aiResponseMap : Map.of("response", aiResponse));
    }

    @PostMapping("/generate-quiz")
    public ResponseEntity<?> generateQuiz(@RequestBody Map<String, String> payload) {
        String content = payload.get("content");
        String lessonTitle = payload.get("lessonTitle");
        
        if (content == null || content.isEmpty()) {
            return ResponseEntity.badRequest().body("Nội dung bài học không được để trống!");
        }

        List<Map<String, Object>> questions = aiClient.generateQuiz(content, lessonTitle);
        return ResponseEntity.ok(questions);
    }
}
