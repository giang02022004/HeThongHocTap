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

    @Autowired
    private com.creativequiz.repository.CourseRepository courseRepository;

    @GetMapping
    public ResponseEntity<?> layTatCaKhoaHoc(
            @org.springframework.security.core.annotation.AuthenticationPrincipal Object principal,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) List<Long> categoryIds,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "6") int size) {
        
        Long companyId = null;
        if (principal instanceof UserDetailsImpl) {
            companyId = ((UserDetailsImpl) principal).getCompanyId();
        }
        
        return ResponseEntity.ok(courseService.getPaginatedActiveCourses(companyId, categoryId, categoryIds, page, size));
    }

    @GetMapping("/admin")
    @org.springframework.security.access.prepost.PreAuthorize("hasRole('ADMIN') or hasRole('COMPANY_ADMIN')")
    public List<Course> layTatCaKhoaHocAdmin(@AuthenticationPrincipal UserDetailsImpl userDetails) {
        if (userDetails.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"))) {
            return courseRepository.findAllActiveAdmin();
        } else {
            return courseRepository.findByCompanyIdAndIsPrivateTrue(userDetails.getCompanyId());
        }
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
                .map(course -> {
                    // Nếu khóa học là private, kiểm tra user có thuộc công ty đó không
                    if (Boolean.TRUE.equals(course.getIsPrivate()) && course.getCompany() != null) {
                        Long courseCompanyId = course.getCompany().getId();
                        Long userCompanyId = com.creativequiz.security.SecurityUtils.getCurrentCompanyId();
                        if (userCompanyId == null || !userCompanyId.equals(courseCompanyId)) {
                            return ResponseEntity.status(403).<Course>build();
                        }
                    }
                    return ResponseEntity.ok(course);
                })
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

    /**
     * PATCH /api/courses/{id}/face-verify-setting
     * Chỉ cập nhật cài đặt xác thực khuôn mặt — KHÔNG chạm vào bài học/câu hỏi.
     */
    @org.springframework.web.bind.annotation.PatchMapping("/{id}/face-verify-setting")
    @org.springframework.security.access.prepost.PreAuthorize("hasRole('ADMIN') or hasRole('COMPANY_ADMIN')")
    public ResponseEntity<?> capNhatXacThucKhuonMat(
            @PathVariable Long id,
            @RequestBody Map<String, Object> body) {
        boolean requireFace = Boolean.TRUE.equals(body.get("requireFaceVerification"));
        return courseRepository.findById(id).map(course -> {
            course.setRequireFaceVerification(requireFace);
            courseRepository.save(course);
            return ResponseEntity.ok().body("Cập nhật cài đặt xác thực khuôn mặt thành công!");
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> xoaKhoaHoc(@PathVariable Long id) {
        boolean success = courseService.softDeleteCourse(id);
        if (success) {
            return ResponseEntity.ok().body("Đã lưu trữ khóa học thành công (Soft Delete)!");
        }
        return ResponseEntity.notFound().build();
    }

    /**
     * GET /api/courses/search?q=keyword
     * Full-text search: tìm theo tên khóa, mô tả, tên bài học, nội dung bài học.
     * Cô lập theo công ty: B2B user chỉ thấy khóa thuộc phạm vi công ty mình.
     */
    @GetMapping("/search")
    public ResponseEntity<?> searchCourses(@RequestParam(name = "q", defaultValue = "") String q) {
        if (q.trim().isEmpty()) {
            return ResponseEntity.ok(List.of());
        }
        Long companyId = com.creativequiz.security.SecurityUtils.getCurrentCompanyId();
        List<Course> results = courseRepository.searchFullText(q.trim(), companyId);

        // Map sang dạng gọn nhẹ cho frontend
        List<Map<String, Object>> response = results.stream().map(c -> {
            Map<String, Object> m = new java.util.LinkedHashMap<>();
            m.put("id", c.getId());
            m.put("title", c.getTitle());
            m.put("description", c.getDescription());
            m.put("level", c.getLevel());
            m.put("imageUrl", c.getImageUrl());
            m.put("category", c.getCategory() != null ? c.getCategory().getName() : null);
            m.put("isPrivate", c.getIsPrivate());
            return m;
        }).collect(java.util.stream.Collectors.toList());

        return ResponseEntity.ok(response);
    }
}
