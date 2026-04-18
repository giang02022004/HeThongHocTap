package com.creativequiz.controllers;

import com.creativequiz.models.Course;
import com.creativequiz.models.Enrollment;
import com.creativequiz.models.User;
import com.creativequiz.repository.CourseRepository;
import com.creativequiz.repository.EnrollmentRepository;
import com.creativequiz.repository.UserRepository;
import com.creativequiz.security.services.UserDetailsImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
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

        // Check if already enrolled
        if (enrollmentRepository.existsByUserIdAndCourseId(currentUserId, courseId)) {
            return ResponseEntity.badRequest().body(Map.of("thongBao", "Bạn đã đăng ký khóa học này rồi!"));
        }

        Optional<Course> courseOpt = courseRepository.findById(courseId);
        if (courseOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        Optional<User> userOpt = userRepository.findById(currentUserId);
        if (userOpt.isEmpty()) {
            return ResponseEntity.status(401).body("Người dùng không tồn tại!");
        }

        Enrollment enrollment = new Enrollment();
        enrollment.setUser(userOpt.get());
        enrollment.setCourse(courseOpt.get());

        enrollmentRepository.save(enrollment);

        return ResponseEntity.ok(Map.of("thongBao", "Đăng ký khóa học thành công!"));
    }
}
