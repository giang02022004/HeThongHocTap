package com.creativequiz.controllers;

import com.creativequiz.models.User;
import com.creativequiz.repository.UserRepository;
import com.creativequiz.security.services.UserDetailsImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;

@RestController
@RequestMapping("/api/user")
public class UserController {

    @Autowired
    private com.creativequiz.services.UserService userService;

    @Autowired
    private com.creativequiz.services.CloudinaryService cloudinaryService;

    @Autowired
    private com.creativequiz.security.jwt.JwtUtils jwtUtils;

    @PostMapping("/avatar")
    public ResponseEntity<?> uploadAvatar(@RequestParam("file") MultipartFile file) {
        Long currentUserId = com.creativequiz.security.SecurityUtils.getCurrentUserId();
        if (currentUserId == null) return ResponseEntity.status(401).body("Chưa đăng nhập!");

        try {
            String avatarUrl = cloudinaryService.upload(file);
            User user = userService.updateAvatar(currentUserId, avatarUrl);
            user.setPassword(null);
            return ResponseEntity.ok(user);
        } catch (IOException e) {
            return ResponseEntity.status(500).body("Lỗi tải ảnh lên Cloudinary: " + e.getMessage());
        } catch (Exception e) {
            return ResponseEntity.status(500).body(e.getMessage());
        }
    }

    @GetMapping("/me")
    public ResponseEntity<?> getCurrentUser() {
        Long currentUserId = com.creativequiz.security.SecurityUtils.getCurrentUserId();
        if (currentUserId == null) return ResponseEntity.status(401).body("Chưa đăng nhập!");
        
        return userService.findById(currentUserId)
                .map(user -> {
                    Map<String, Object> u = new HashMap<>();
                    u.put("id", user.getId());
                    u.put("username", user.getUsername());
                    u.put("email", user.getEmail());
                    u.put("role", user.getRole());
                    u.put("goals", user.getGoals());
                    u.put("job", user.getJob());
                    u.put("level", user.getLevel());
                    u.put("avatar", user.getAvatar());
                    u.put("interests", user.getInterests());
                    u.put("skills", user.getSkills());
                    return ResponseEntity.ok((Object) u);
                })
                .orElse(ResponseEntity.status(404).body("Không tìm thấy người dùng!"));
    }

    @PutMapping("/me")
    public ResponseEntity<?> updateProfile(@RequestBody User profileData) {
        Long currentUserId = com.creativequiz.security.SecurityUtils.getCurrentUserId();
        if (currentUserId == null) return ResponseEntity.status(401).body("Chưa đăng nhập!");

        try {
            User user = userService.updateProfile(currentUserId, profileData);
            
            Map<String, Object> response = new HashMap<>();
            response.put("id", user.getId());
            response.put("username", user.getUsername());
            response.put("email", user.getEmail());
            response.put("role", user.getRole());
            response.put("goals", user.getGoals());
            response.put("job", user.getJob());
            response.put("level", user.getLevel());
            response.put("avatar", user.getAvatar());
            response.put("interests", user.getInterests());
            response.put("message", "Cập nhật thành công!");
            
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(404).body(e.getMessage());
        }
    }

    @PostMapping("/change-password")
    public ResponseEntity<?> changePassword(@RequestBody PasswordChangeRequest request) {
        Long currentUserId = com.creativequiz.security.SecurityUtils.getCurrentUserId();
        if (currentUserId == null) return ResponseEntity.status(401).body("Chưa đăng nhập!");

        try {
            userService.changePassword(currentUserId, request.getOldPassword(), request.getNewPassword());
            return ResponseEntity.ok(Map.of("message", "Đổi mật khẩu thành công!"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    public static class PasswordChangeRequest {
        private String oldPassword;
        private String newPassword;

        public String getOldPassword() { return oldPassword; }
        public void setOldPassword(String oldPassword) { this.oldPassword = oldPassword; }
        public String getNewPassword() { return newPassword; }
        public void setNewPassword(String newPassword) { this.newPassword = newPassword; }
    }
}
