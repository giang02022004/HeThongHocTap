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

@CrossOrigin(origins = "http://localhost:5173", maxAge = 3600, allowCredentials = "true")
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
    public ResponseEntity<?> uploadAvatar(
            @AuthenticationPrincipal UserDetailsImpl currentUser,
            @RequestParam("file") MultipartFile file) {
        
        if (currentUser == null) return ResponseEntity.status(401).body("Chưa đăng nhập!");

        try {
            String avatarUrl = cloudinaryService.upload(file);
            User user = userService.updateAvatar(currentUser.getId(), avatarUrl);
            user.setPassword(null);
            return ResponseEntity.ok(user);
        } catch (IOException e) {
            return ResponseEntity.status(500).body("Lỗi tải ảnh lên Cloudinary: " + e.getMessage());
        } catch (Exception e) {
            return ResponseEntity.status(500).body(e.getMessage());
        }
    }

    @GetMapping("/me")
    public ResponseEntity<?> getCurrentUser(@AuthenticationPrincipal UserDetailsImpl currentUser) {
        if (currentUser == null) return ResponseEntity.status(401).body("Chưa đăng nhập!");
        
        return userService.findById(currentUser.getId())
                .map(user -> {
                    user.setPassword(null);
                    return ResponseEntity.ok((Object) user);
                })
                .orElse(ResponseEntity.status(404).body("Không tìm thấy người dùng!"));
    }

    @PutMapping("/me")
    public ResponseEntity<?> updateProfile(
            @AuthenticationPrincipal UserDetailsImpl currentUser,
            @RequestBody User profileData) {
        
        if (currentUser == null) return ResponseEntity.status(401).body("Chưa đăng nhập!");

        try {
            User user = userService.updateProfile(currentUser.getId(), profileData);
            user.setPassword(null);
            
            Map<String, Object> response = new HashMap<>();
            response.put("message", "Cập nhật thông tin thành công!");
            response.put("user", user);
            
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.status(404).body(e.getMessage());
        }
    }

    @PostMapping("/change-password")
    public ResponseEntity<?> changePassword(
            @AuthenticationPrincipal UserDetailsImpl currentUser,
            @RequestBody PasswordChangeRequest request) {
        
        if (currentUser == null) return ResponseEntity.status(401).body("Chưa đăng nhập!");

        try {
            userService.changePassword(currentUser.getId(), request.getOldPassword(), request.getNewPassword());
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
