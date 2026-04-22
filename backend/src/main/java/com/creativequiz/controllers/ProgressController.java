package com.creativequiz.controllers;

import com.creativequiz.services.ProgressService;
import com.creativequiz.security.services.UserDetailsImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/progress")
public class ProgressController {

    @Autowired
    private ProgressService progressService;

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

    @GetMapping("/leaderboard")
    public ResponseEntity<?> getLeaderboard() {
        return ResponseEntity.ok(progressService.getLeaderboard());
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
}
