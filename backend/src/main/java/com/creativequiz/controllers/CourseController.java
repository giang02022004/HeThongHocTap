package com.creativequiz.controllers;

import com.creativequiz.models.Course;
import com.creativequiz.payload.request.CourseRequest;
import com.creativequiz.services.CourseService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.creativequiz.security.services.UserDetailsImpl;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/courses")
public class CourseController {

    @Autowired
    private CourseService courseService;

    @GetMapping
    public List<Course> layTatCaKhoaHoc() {
        return courseService.getAllActiveCourses();
    }

    @GetMapping("/recommendations")
    public ResponseEntity<?> layGoiYKhoaHoc() {
        Long currentUserId = com.creativequiz.security.SecurityUtils.getCurrentUserId();
        if (currentUserId == null) return ResponseEntity.ok(java.util.List.of());
        
        java.util.List<java.util.Map<String, Object>> recommendations = courseService.getAiRecommendedCourses(currentUserId);
        return ResponseEntity.ok(recommendations);
    }
    
    /**
     * Endpoint phụ để tạo dữ liệu mẫu cho User để test gợi ý
     */
    @PostMapping("/test-profile")
    public ResponseEntity<?> snapTestData() {
        Long currentUserId = com.creativequiz.security.SecurityUtils.getCurrentUserId();
        if (currentUserId == null) return ResponseEntity.status(401).body("Chưa đăng nhập!");
        courseService.updateProfileForTesting(currentUserId);
        return ResponseEntity.ok("Đã cập nhật Profile mẫu cho bạn! Hãy tải lại Dashboard để xem gợi ý AI.");
    }

    @GetMapping("/{id}")
    public ResponseEntity<Course> layKhoaHocTheoId(@PathVariable Long id) {
        return courseService.getCourseById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<?> taoKhoaHocMoi(@RequestBody CourseRequest yeuCau) {
        courseService.createCourse(yeuCau);
        return ResponseEntity.ok().body("Tạo khóa học thành công!");
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> capNhatKhoaHoc(@PathVariable Long id, @RequestBody CourseRequest yeuCau) {
        boolean success = courseService.updateCourse(id, yeuCau);
        if (success) {
            return ResponseEntity.ok().body("Cập nhật khóa học thành công!");
        }
        return ResponseEntity.notFound().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> xoaKhoaHoc(@PathVariable Long id) {
        boolean success = courseService.softDeleteCourse(id);
        if (success) {
            return ResponseEntity.ok().body("Đã lưu trữ khóa học thành công (Soft Delete)!");
        }
        return ResponseEntity.notFound().build();
    }
}
