package com.creativequiz.controllers;

import com.creativequiz.models.Category;
import com.creativequiz.services.CategoryService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;

import java.util.List;

@RestController
@RequestMapping("/api/categories")
public class CategoryController {

    @Autowired
    private CategoryService categoryService;

    @Autowired
    private com.creativequiz.repository.CategoryRepository categoryRepository;

    @GetMapping
    public ResponseEntity<List<Category>> getAllCategories() {
        return ResponseEntity.ok(categoryService.layTatCaDanhMucHoatDong());
    }

    @GetMapping("/admin")
    @PreAuthorize("hasRole('ADMIN') or hasRole('COMPANY_ADMIN')")
    public ResponseEntity<List<Category>> getAllCategoriesAdmin(@org.springframework.security.core.annotation.AuthenticationPrincipal com.creativequiz.security.services.UserDetailsImpl userDetails) {
        if (userDetails.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"))) {
            return ResponseEntity.ok(categoryService.layTatCaDanhMucAdmin());
        } else {
            return ResponseEntity.ok(categoryRepository.findByCompanyIdAndIsPrivateTrue(userDetails.getCompanyId()));
        }
    }

    @PostMapping
    public ResponseEntity<Category> createCategory(@RequestBody Category category) {
        return ResponseEntity.ok(categoryService.luuDanhMuc(category));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Category> updateCategory(@PathVariable Long id, @RequestBody Category category) {
        return categoryService.capNhatDanhMuc(id, category)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteCategory(@PathVariable Long id) {
        boolean success = categoryService.xoaDanhMuc(id);
        if (success) {
            return ResponseEntity.ok().body("Xử lý xóa danh mục thành công!");
        }
        return ResponseEntity.notFound().build();
    }
}
