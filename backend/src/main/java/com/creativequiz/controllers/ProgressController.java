package com.creativequiz.controllers;

import com.creativequiz.models.Course;
import com.creativequiz.models.Enrollment;
import com.creativequiz.models.LearningProgress;
import com.creativequiz.models.QuizResult;
import com.creativequiz.repository.EnrollmentRepository;
import com.creativequiz.repository.LearningProgressRepository;
import com.creativequiz.repository.QuizResultRepository;
import com.creativequiz.services.ProgressService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/progress")
public class ProgressController {

    @Autowired
    private ProgressService progressService;

    @Autowired
    private EnrollmentRepository enrollmentRepository;

    @Autowired
    private LearningProgressRepository learningProgressRepository;

    @Autowired
    private QuizResultRepository quizResultRepository;

    /**
     * Admin endpoint: Lấy toàn bộ danh sách enrollment + tiến độ học.
     * ROLE_ADMIN     → thấy enrollment của user B2C (không thuộc công ty nào)
     * ROLE_COMPANY_ADMIN → thấy enrollment của user thuộc công ty mình
     */
    @GetMapping("/admin/enrollments")
    @PreAuthorize("hasRole('ADMIN') or hasRole('COMPANY_ADMIN')")
    public ResponseEntity<?> getAdminEnrollments() {
        Long companyId = com.creativequiz.security.SecurityUtils.getCurrentCompanyId();
        String role = com.creativequiz.security.SecurityUtils.getCurrentRole();

        // Lấy toàn bộ enrollment, sau đó lọc theo role
        List<Enrollment> allEnrollments = enrollmentRepository.findAll();

        List<Map<String, Object>> result = new ArrayList<>();

        for (Enrollment en : allEnrollments) {
            if (en.getUser() == null || en.getCourse() == null) continue;

            // Lọc theo role:
            Long userCompanyId = en.getUser().getCompany() != null
                    ? en.getUser().getCompany().getId() : null;

            if ("ROLE_COMPANY_ADMIN".equals(role)) {
                // Company Admin chỉ thấy user thuộc công ty mình
                if (!Objects.equals(userCompanyId, companyId)) continue;
            } else {
                // Super Admin chỉ thấy user B2C (không công ty)
                if (userCompanyId != null) continue;
            }

            Course course = en.getCourse();
            Long userId = en.getUser().getId();

            // Tính % tiến độ
            List<Long> lessonIds = course.getLessons().stream()
                    .map(l -> l.getId()).collect(Collectors.toList());
            int totalLessons = lessonIds.size();
            int completedLessons = 0;
            if (!lessonIds.isEmpty()) {
                List<LearningProgress> progress =
                        learningProgressRepository.findByUserIdAndLessonIdIn(userId, lessonIds);
                completedLessons = (int) progress.stream()
                        .filter(p -> Boolean.TRUE.equals(p.getWatchedVideo()))
                        .count();
            }
            int progressPercent = totalLessons == 0 ? 100
                    : (int) Math.round((double) completedLessons / totalLessons * 100);

            // Điểm quiz cao nhất
            List<Long> quizIds = course.getQuizzes().stream()
                    .map(q -> q.getId()).collect(Collectors.toList());
            Float bestScore = null;
            if (!quizIds.isEmpty()) {
                bestScore = quizResultRepository.findByUserId(userId).stream()
                        .filter(qr -> qr.getQuiz() != null && quizIds.contains(qr.getQuiz().getId()))
                        .map(QuizResult::getScore)
                        .filter(Objects::nonNull)
                        .max(Comparator.naturalOrder())
                        .orElse(null);
            }

            Map<String, Object> row = new HashMap<>();
            row.put("enrollmentId", en.getId());
            row.put("enrolledAt", en.getEnrolledAt());
            // User info
            Map<String, Object> userInfo = new HashMap<>();
            userInfo.put("id", en.getUser().getId());
            userInfo.put("username", en.getUser().getUsername());
            userInfo.put("email", en.getUser().getEmail());
            userInfo.put("avatar", en.getUser().getAvatar());
            row.put("user", userInfo);
            // Course info
            Map<String, Object> courseInfo = new HashMap<>();
            courseInfo.put("id", course.getId());
            courseInfo.put("title", course.getTitle());
            courseInfo.put("imageUrl", course.getImageUrl());
            courseInfo.put("category", course.getCategory() != null ? course.getCategory().getName() : "Khác");
            row.put("course", courseInfo);
            // Progress
            row.put("progressPercent", progressPercent);
            row.put("completedLessons", completedLessons);
            row.put("totalLessons", totalLessons);
            row.put("bestScore", bestScore);

            result.add(row);
        }

        // Sắp xếp: tiến độ thấp lên đầu (cần hỗ trợ trước)
        result.sort(Comparator.comparingInt(r -> (int) r.get("progressPercent")));

        return ResponseEntity.ok(result);
    }

    @PostMapping("/activity")
    public ResponseEntity<?> logUserActivity(@RequestBody Map<String, Object> request) {
        Long currentUserId = com.creativequiz.security.SecurityUtils.getCurrentUserId();
        if (currentUserId == null) return ResponseEntity.status(401).body("Chưa đăng nhập!");
        
        String type = (String) request.get("type");
        Long targetId = request.get("targetId") != null ? Long.valueOf(request.get("targetId").toString()) : null;
        String details = (String) request.get("details");

        progressService.logActivity(currentUserId, type, targetId, details);
        
        return ResponseEntity.ok().build();
    }

    @GetMapping("/my-enrollments")
    public ResponseEntity<?> getMyEnrollments() {
        Long currentUserId = com.creativequiz.security.SecurityUtils.getCurrentUserId();
        
        if (currentUserId == null) {
            System.err.println("[ProgressController] Unauthorized access attempt to /my-enrollments");
            return ResponseEntity.status(401).body("Chưa đăng nhập hoặc phiên làm việc hết hạn!");
        }
        return ResponseEntity.ok(progressService.getMyEnrollmentsProgress(currentUserId));
    }

    @PostMapping("/retake/{courseId}")
    public ResponseEntity<?> retakeCourse(@PathVariable Long courseId) {
        Long currentUserId = com.creativequiz.security.SecurityUtils.getCurrentUserId();
        if (currentUserId == null) return ResponseEntity.status(401).body("Chưa đăng nhập!");

        progressService.resetCourseForRetake(currentUserId, courseId);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/leaderboard")
    public ResponseEntity<?> getLeaderboard() {
        Long companyId = com.creativequiz.security.SecurityUtils.getCurrentCompanyId();
        return ResponseEntity.ok(progressService.getLeaderboard(companyId));
    }

    // --- QUIZ DRAFT & SUBMISSION ---
    
    @PostMapping("/quiz-draft")
    public ResponseEntity<?> saveQuizDraft(@RequestBody Map<String, Object> request) {
        Long currentUserId = com.creativequiz.security.SecurityUtils.getCurrentUserId();
        if (currentUserId == null) return ResponseEntity.status(401).body("Chưa đăng nhập!");

        try {
            Object qIdObj = request.get("quizId");
            if (qIdObj == null) return ResponseEntity.badRequest().body("Thiếu quizId!");
            
            Long quizId = Long.valueOf(qIdObj.toString());
            String duLieu = (String) request.get("duLieu");
            
            progressService.luuBanNhap(currentUserId, quizId, duLieu);
            return ResponseEntity.ok("Đã lưu nháp thành công");
        } catch (Exception e) {
            System.err.println("LỖI LƯU NHÁP: " + e.getMessage());
            return ResponseEntity.internalServerError().body("Lỗi hệ thống khi lưu nháp: " + e.getMessage());
        }
    }

    @PostMapping("/log-search")
    public ResponseEntity<?> logSearch(@RequestBody Map<String, String> request) {
        Long currentUserId = com.creativequiz.security.SecurityUtils.getCurrentUserId();
        if (currentUserId == null) return ResponseEntity.status(401).body("Chưa đăng nhập!");

        String query = request.get("query");
        if (query != null && !query.trim().isEmpty()) {
            progressService.logActivity(currentUserId, "SEARCH_COURSE", null, "Tìm kiếm: " + query);
        }
        return ResponseEntity.ok().build();
    }

    @GetMapping("/quiz-draft/{quizId}")
    public ResponseEntity<?> getQuizDraft(@PathVariable Long quizId) {
        Long currentUserId = com.creativequiz.security.SecurityUtils.getCurrentUserId();
        if (currentUserId == null) return ResponseEntity.status(401).body("Chưa đăng nhập!");

        String duLieu = progressService.layBanNhap(currentUserId, quizId);
        return ResponseEntity.ok(Map.of("duLieu", duLieu != null ? duLieu : ""));
    }

    @PostMapping("/submit-quiz")
    public ResponseEntity<?> submitQuiz(@RequestBody ProgressService.QuizResultSubmissionDTO request) {
        Long currentUserId = com.creativequiz.security.SecurityUtils.getCurrentUserId();
        if (currentUserId == null) return ResponseEntity.status(401).body("Chưa đăng nhập!");

        return ResponseEntity.ok(progressService.submitQuiz(currentUserId, request));
    }

    @GetMapping("/course/{courseId}")
    public ResponseEntity<?> getCourseProgress(@PathVariable Long courseId) {
        Long currentUserId = com.creativequiz.security.SecurityUtils.getCurrentUserId();
        if (currentUserId == null) return ResponseEntity.status(401).body("Chưa đăng nhập!");

        return ResponseEntity.ok(progressService.getCourseProgressDetail(currentUserId, courseId));
    }

    @PostMapping("/lesson/{lessonId}/watched")
    public ResponseEntity<?> markWatched(@PathVariable Long lessonId) {
        Long currentUserId = com.creativequiz.security.SecurityUtils.getCurrentUserId();
        if (currentUserId == null) return ResponseEntity.status(401).body("Chưa đăng nhập!");

        progressService.markLessonAsWatched(currentUserId, lessonId);
        return ResponseEntity.ok().build();
    }

    // ── QUIZ HISTORY ──────────────────────────────────────────────────────────

    /**
     * GET /api/progress/quiz-history
     * Lịch sử làm bài của user hiện tại — chi tiết từng lần nộp bài.
     */
    @GetMapping("/quiz-history")
    public ResponseEntity<?> getQuizHistory() {
        Long currentUserId = com.creativequiz.security.SecurityUtils.getCurrentUserId();
        if (currentUserId == null) return ResponseEntity.status(401).body("Chưa đăng nhập!");

        List<QuizResult> results = quizResultRepository.findByUserId(currentUserId);
        results.sort(Comparator.comparing(QuizResult::getSubmittedAt).reversed());

        List<Map<String, Object>> response = results.stream().map(r -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", r.getId());
            m.put("quizId", r.getQuiz() != null ? r.getQuiz().getId() : null);
            m.put("quizTitle", r.getQuiz() != null ? r.getQuiz().getTitle() : "Không xác định");
            m.put("courseTitle", (r.getQuiz() != null && r.getQuiz().getCourse() != null)
                    ? r.getQuiz().getCourse().getTitle() : null);
            m.put("score", r.getScore());
            m.put("level", r.getLevel());
            m.put("timeTaken", r.getTimeTaken());
            m.put("submittedAt", r.getSubmittedAt());
            return m;
        }).collect(Collectors.toList());

        return ResponseEntity.ok(response);
    }

    // ── CERTIFICATE ───────────────────────────────────────────────────────────

    /**
     * GET /api/progress/certificate/{courseId}
     * Lấy dữ liệu chứng chỉ — chỉ trả về nếu user đã hoàn thành khóa học (maxScore >= 80).
     */
    @GetMapping("/certificate/{courseId}")
    public ResponseEntity<?> getCertificate(@PathVariable Long courseId) {
        Long currentUserId = com.creativequiz.security.SecurityUtils.getCurrentUserId();
        if (currentUserId == null) return ResponseEntity.status(401).body("Chưa đăng nhập!");

        // Kiểm tra enrollment tồn tại
        Optional<com.creativequiz.models.Enrollment> enrollment =
                enrollmentRepository.findByUserId(currentUserId).stream()
                        .filter(en -> en.getCourse() != null && courseId.equals(en.getCourse().getId()))
                        .findFirst();

        if (enrollment.isEmpty()) {
            return ResponseEntity.status(403).body("Bạn chưa đăng ký khóa học này!");
        }

        // Lấy điểm cao nhất từ tất cả bài quiz của khóa
        List<QuizResult> results = quizResultRepository.findByUserId(currentUserId).stream()
                .filter(r -> r.getQuiz() != null && r.getQuiz().getCourse() != null
                        && courseId.equals(r.getQuiz().getCourse().getId()))
                .collect(Collectors.toList());

        float maxScore = results.stream()
                .map(r -> r.getScore() != null ? r.getScore() : 0f)
                .max(Float::compareTo).orElse(0f);

        if (maxScore < 80) {
            return ResponseEntity.status(403).body(
                "Bạn chưa đủ điều kiện nhận chứng chỉ. Điểm tối thiểu cần đạt: 80/100.");
        }

        // Build certificate data
        com.creativequiz.models.User user = enrollment.get().getUser();
        com.creativequiz.models.Course course = enrollment.get().getCourse();

        Map<String, Object> cert = new LinkedHashMap<>();
        cert.put("certificateId", "CERT-" + currentUserId + "-" + courseId);
        cert.put("userId", currentUserId);
        cert.put("username", user.getUsername());
        cert.put("userEmail", user.getEmail());
        cert.put("courseId", courseId);
        cert.put("courseTitle", course.getTitle());
        cert.put("courseLevel", course.getLevel());
        cert.put("score", maxScore);
        cert.put("issuedAt", enrollment.get().getEnrolledAt());
        cert.put("companyName", user.getCompany() != null ? user.getCompany().getName() : null);

        return ResponseEntity.ok(cert);
    }
}
