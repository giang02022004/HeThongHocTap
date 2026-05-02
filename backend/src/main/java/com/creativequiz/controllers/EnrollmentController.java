package com.creativequiz.controllers;

import com.creativequiz.models.Course;
import com.creativequiz.models.Enrollment;
import com.creativequiz.models.User;
import com.creativequiz.repository.CourseRepository;
import com.creativequiz.repository.EnrollmentRepository;
import com.creativequiz.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/enrollments")
public class EnrollmentController {

    @Autowired
    private EnrollmentRepository enrollmentRepository;

    @Autowired
    private CourseRepository courseRepository;

    @Autowired
    private UserRepository userRepository;

    @PostMapping("/register/{courseId}")
    public ResponseEntity<?> registerCourse(@PathVariable Long courseId) {
        Long currentUserId = com.creativequiz.security.SecurityUtils.getCurrentUserId();
        
        if (currentUserId == null) {
            return ResponseEntity.status(401).body("Chưa đăng nhập!");
        }

        Optional<Course> courseOpt = courseRepository.findById(courseId);
        if (courseOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        Optional<User> userOpt = userRepository.findById(currentUserId);
        if (userOpt.isEmpty()) {
            return ResponseEntity.status(401).body("Người dùng không tồn tại!");
        }

        Course course = courseOpt.get();
        User user = userOpt.get();

        // ── Kiểm tra khóa học private ─────────────────────────────────────────
        // Nếu course là private (gắn với 1 công ty cụ thể):
        //   - User không thuộc công ty nào → từ chối
        //   - User thuộc công ty khác → từ chối
        //   - User thuộc đúng công ty đó → cho phép
        if (Boolean.TRUE.equals(course.getIsPrivate()) && course.getCompany() != null) {
            Long courseCompanyId = course.getCompany().getId();
            Long userCompanyId = (user.getCompany() != null) ? user.getCompany().getId() : null;

            if (userCompanyId == null || !userCompanyId.equals(courseCompanyId)) {
                return ResponseEntity.status(403).body(Map.of(
                    "thongBao", "Khóa học này chỉ dành riêng cho thành viên nội bộ doanh nghiệp."
                ));
            }
        }
        // ─────────────────────────────────────────────────────────────────────

        // Check if already enrolled
        if (enrollmentRepository.existsByUserIdAndCourseId(currentUserId, courseId)) {
            return ResponseEntity.badRequest().body(Map.of("thongBao", "Bạn đã đăng ký khóa học này rồi!"));
        }

        Enrollment enrollment = new Enrollment();
        enrollment.setUser(user);
        enrollment.setCourse(course);

        enrollmentRepository.save(enrollment);

        return ResponseEntity.ok(Map.of("thongBao", "Đăng ký khóa học thành công!"));
    }
}
