package com.creativequiz.controllers;

import com.creativequiz.security.SecurityUtils;
import com.creativequiz.services.ReminderService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/reminders")
public class ReminderController {

    @Autowired
    private ReminderService reminderService;

    @GetMapping("/me")
    public ResponseEntity<?> getMyReminder() {
        Long currentUserId = SecurityUtils.getCurrentUserId();
        if (currentUserId == null) {
            return ResponseEntity.status(401).body("Chua dang nhap!");
        }
        return ResponseEntity.ok(reminderService.getReminderForUser(currentUserId));
    }

    @GetMapping("/test-smtp")
    public ResponseEntity<?> testSmtp(@RequestParam String to) {
        try {
            reminderService.sendTestEmail(to);
            return ResponseEntity.ok("Gửi email thử nghiệm thành công đến: " + to);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body("Gửi email thất bại: " + e.getMessage());
        }
    }

    @GetMapping("/trigger-emails")
    public ResponseEntity<?> triggerEmails() {
        try {
            reminderService.sendDailyEmailReminders();
            return ResponseEntity.ok("Đã kích hoạt tiến trình gửi email nhắc nhở học tập! Hãy kiểm tra log server để xem chi tiết.");
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body("Lỗi kích hoạt tiến trình: " + e.getMessage());
        }
    }

    @org.springframework.web.bind.annotation.PostMapping("/send")
    public ResponseEntity<?> sendReminderToUser(@RequestParam Long userId) {
        try {
            reminderService.sendReminderEmailToUser(userId);
            return ResponseEntity.ok("Đã gửi email nhắc nhở tới người dùng!");
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body("Gửi email thất bại: " + e.getMessage());
        }
    }
}
