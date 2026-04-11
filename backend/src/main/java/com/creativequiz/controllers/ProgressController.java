package com.creativequiz.controllers;

import com.creativequiz.models.*;
import com.creativequiz.services.ProgressService;
import com.creativequiz.security.services.UserDetailsImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@CrossOrigin(origins = "*", maxAge = 3600)
@RestController
@RequestMapping("/api/progress")
public class ProgressController {

    @Autowired
    private ProgressService progressService;

    /**
     * Lấy danh sách toàn bộ các khóa học đang tham gia kèm theo tiến độ thật
     */
    @GetMapping("/my-enrollments")
    public ResponseEntity<?> layTienDoCacKhoaHocCuaToi(
            @AuthenticationPrincipal UserDetailsImpl nguoiDungHienTai) {

        if (nguoiDungHienTai == null) {
            return ResponseEntity.status(401).body("Chưa đăng nhập!");
        }

        return ResponseEntity.ok(progressService.getMyEnrollmentsProgress(nguoiDungHienTai.getId()));
    }

    /**
     * Lấy tiến độ học của user cho một khóa học cụ thể
     */
    @GetMapping("/course/{courseId}")
    public ResponseEntity<?> layTienDoBaiHoc(
            @PathVariable Long courseId,
            @AuthenticationPrincipal UserDetailsImpl nguoiDungHienTai) {

        if (nguoiDungHienTai == null) return ResponseEntity.status(401).body("Chưa đăng nhập!");

        Map<String, Object> phanHoi = progressService.getCourseProgressDetail(nguoiDungHienTai.getId(), courseId);
        if (phanHoi == null) return ResponseEntity.notFound().build();

        return ResponseEntity.ok(phanHoi);
    }

    @PostMapping("/lesson/{lessonId}/watched")
    public ResponseEntity<?> danhDauDaXem(
            @PathVariable Long lessonId,
            @AuthenticationPrincipal UserDetailsImpl nguoiDungHienTai) {

        if (nguoiDungHienTai == null) return ResponseEntity.status(401).body("Chưa đăng nhập!");

        progressService.markLessonAsWatched(nguoiDungHienTai.getId(), lessonId);
        return ResponseEntity.ok(Map.of("thongBao", "Đã đánh dấu hoàn thành bài học!"));
    }

    /**
     * Lưu điểm số và cập nhật tiến độ
     */
    @PostMapping("/submit-quiz")
    public ResponseEntity<?> submitQuiz(
            @RequestBody ProgressService.QuizResultSubmissionDTO request,
            @AuthenticationPrincipal UserDetailsImpl currentUser) {

        if (currentUser == null) return ResponseEntity.status(401).body("Chưa đăng nhập!");

        QuizResult result = progressService.submitQuiz(currentUser.getId(), request);

        return ResponseEntity.ok(Map.of(
            "message", "Đã lưu kết quả thành công!",
            "score", result.getScore()
        ));
    }

    /**
     * Lấy bản nháp bài thi (nếu có)
     */
    @GetMapping("/quiz-draft/{quizId}")
    public ResponseEntity<?> layBanNhap(
            @PathVariable Long quizId,
            @AuthenticationPrincipal UserDetailsImpl currentUser) {
        
        if (currentUser == null) return ResponseEntity.status(401).body("Chưa đăng nhập!");
        
        String banNhap = progressService.layBanNhap(currentUser.getId(), quizId);
        Map<String, String> phanHoi = new HashMap<>();
        phanHoi.put("duLieu", banNhap != null ? banNhap : "");
        return ResponseEntity.ok(phanHoi);
    }

    /**
     * Lưu bản nháp bài thi
     */
    @PostMapping("/quiz-draft")
    public ResponseEntity<?> luuBanNhap(
            @RequestBody Map<String, Object> request,
            @AuthenticationPrincipal UserDetailsImpl currentUser) {
        
        if (currentUser == null) return ResponseEntity.status(401).body("Chưa đăng nhập!");
        
        try {
            Long quizId = Long.valueOf(request.get("quizId").toString());
            String duLieu = request.get("duLieu").toString();
            
            progressService.luuBanNhap(currentUser.getId(), quizId, duLieu);
            return ResponseEntity.ok(Map.of("message", "Đã lưu bản nháp!"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Dữ liệu bản nháp không hợp lệ!");
        }
    }
    @GetMapping("/leaderboard")
    public ResponseEntity<?> layBangXepHang() {
        return ResponseEntity.ok(progressService.getLeaderboard());
    }
}
