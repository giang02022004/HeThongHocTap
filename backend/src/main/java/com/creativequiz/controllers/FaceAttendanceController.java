package com.creativequiz.controllers;

import com.creativequiz.models.User;
import com.creativequiz.repository.UserRepository;
import com.creativequiz.security.SecurityUtils;
import com.creativequiz.services.AIServiceClient;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

import org.springframework.transaction.annotation.Transactional;

@RestController
@RequestMapping("/api/face")
public class FaceAttendanceController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private AIServiceClient aiClient;

    /**
     * Đăng ký khuôn mặt mẫu
     */
    @PostMapping("/register")
    @Transactional
    public ResponseEntity<?> registerFace(@RequestBody Map<String, String> payload) {
        Long userId = SecurityUtils.getCurrentUserId();
        String imageBase64 = payload.get("image");

        System.out.println("DEBUG: Nhan yeu cau dang ky khuon mat cho User ID: " + userId);
        if (imageBase64 != null) {
            System.out.println("DEBUG: Do dai chuoi anh nhan duoc: " + imageBase64.length());
        }

        if (userId == null || imageBase64 == null || imageBase64.isEmpty()) {
            return ResponseEntity.badRequest().body("Thiếu thông tin người dùng hoặc ảnh!");
        }

        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isPresent()) {
            User user = userOpt.get();
            user.setFaceImage(imageBase64);
            userRepository.saveAndFlush(user); // Dùng saveAndFlush để ép lưu ngay lập tức
            System.out.println("DEBUG: Da goi saveAndFlush user vao DB.");
            return ResponseEntity.ok("Đăng ký khuôn mặt thành công!");
        }

        return ResponseEntity.notFound().build();
    }

    /**
     * Xác thực khuôn mặt để điểm danh
     */
    @PostMapping("/verify")
    public ResponseEntity<?> verifyFace(@RequestBody Map<String, String> payload) {
        Long userId = SecurityUtils.getCurrentUserId();
        String capturedImage = payload.get("image");

        if (userId == null || capturedImage == null) {
            return ResponseEntity.badRequest().body("Thiếu thông tin người dùng hoặc ảnh chụp!");
        }

        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isEmpty() || userOpt.get().getFaceImage() == null) {
            return ResponseEntity.badRequest().body("Người dùng chưa đăng ký khuôn mặt mẫu!");
        }

        String storedImage = userOpt.get().getFaceImage();
        
        // Gọi Python Service để so khớp
        Map<String, Object> result = aiClient.verifyFace(storedImage, capturedImage);
        
        return ResponseEntity.ok(result);
    }
}
