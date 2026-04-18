package com.creativequiz.repository;

import com.creativequiz.models.AiChatMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import org.springframework.data.jpa.repository.Modifying;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Timestamp;
import java.util.List;

@Repository
public interface AiChatMessageRepository extends JpaRepository<AiChatMessage, Long> {
    
    // Tìm lịch sử chat của user trong khoảng thời gian nhất định, sắp xếp theo thời gian mới nhất
    List<AiChatMessage> findByUserIdAndCreatedAtAfterOrderByCreatedAtAsc(Long userId, Timestamp startDate);

    // Lấy toàn bộ lịch sử chat của user sắp xếp theo thời gian
    List<AiChatMessage> findByUserIdOrderByCreatedAtAsc(Long userId);
    
    // Lấy 10 tin nhắn gần nhất để làm ngữ cảnh cho AI
    @Query(value = "SELECT * FROM ai_chat_messages WHERE nguoi_dung_id = :userId AND ngay_tao > :startDate ORDER BY ngay_tao DESC LIMIT :limit", nativeQuery = true)
    List<AiChatMessage> findRecentMessagesWithLimit(
            @Param("userId") Long userId, 
            @Param("startDate") Timestamp startDate, 
            @Param("limit") int limit);

    // Xóa lịch sử chat cũ hơn một mốc thời gian
    @Transactional
    @Modifying
    @Query("DELETE FROM AiChatMessage m WHERE m.createdAt < :date")
    void deleteByCreatedAtBefore(@Param("date") Timestamp date);
}
