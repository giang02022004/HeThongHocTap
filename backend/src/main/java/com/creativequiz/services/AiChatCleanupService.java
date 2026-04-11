package com.creativequiz.services;

import com.creativequiz.repository.AiChatMessageRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.sql.Timestamp;

@Service
public class AiChatCleanupService {

    @Autowired
    private AiChatMessageRepository aiChatRepo;

    /**
     * Tự động chạy mỗi ngày lúc 00:00 sáng
     * Để xóa dữ liệu chat cũ hơn 10 ngày
     */
    @Scheduled(cron = "0 0 0 * * *")
    public void deleteOldMessages() {
        // Mốc thời gian: Hiện tại trừ đi 10 ngày
        Timestamp mocThoiGian = new Timestamp(System.currentTimeMillis() - (10L * 24 * 60 * 60 * 1000));
        
        System.out.println("[SmartBuddy Cleanup] Đang dọn dẹp tin nhắn cũ hơn: " + mocThoiGian);
        aiChatRepo.deleteByCreatedAtBefore(mocThoiGian);
        System.out.println("[SmartBuddy Cleanup] Đã hoàn tất dọn dẹp.");
    }
}
