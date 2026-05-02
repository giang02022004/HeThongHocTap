package com.creativequiz.repository;

import com.creativequiz.models.ChatMessage;
import com.creativequiz.models.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {

    @Query("SELECT m FROM ChatMessage m WHERE " +
           "(m.sender = :user1 AND m.recipient = :user2) OR " +
           "(m.sender = :user2 AND m.recipient = :user1) OR " +
           "(m.recipient IS NULL AND ((:isU1Admin = true AND m.sender = :user2) OR (:isU2Admin = true AND m.sender = :user1))) " +
           "ORDER BY m.createdAt ASC")
    List<ChatMessage> findChatHistory(
            @Param("user1") User user1, 
            @Param("user2") User user2, 
            @Param("isU1Admin") boolean isU1Admin, 
            @Param("isU2Admin") boolean isU2Admin);

    @Query("SELECT DISTINCT m.sender FROM ChatMessage m WHERE m.recipient IS NULL AND m.sender.company IS NULL AND m.sender.role NOT LIKE '%ADMIN%'")
    List<User> findUsersWhoMessagedAdmin();

    @Query("SELECT DISTINCT m.sender FROM ChatMessage m WHERE m.recipient IS NULL AND m.sender.company.id = :companyId AND m.sender.role NOT LIKE '%ADMIN%'")
    List<User> findUsersWhoMessagedAdminByCompanyId(@Param("companyId") Long companyId);

    @Query(value = "SELECT c.* FROM tin_nhan_chat c " +
           "JOIN nguoi_dung s ON c.nguoi_gui_id = s.id " +
           "WHERE (c.nguoi_gui_id = :userId AND c.nguoi_nhan_id IS NULL) " +
           "   OR (c.nguoi_nhan_id = :userId AND s.vai_tro LIKE '%ADMIN%') " +
           "ORDER BY c.ngay_tao ASC", nativeQuery = true)
    List<ChatMessage> findUserAdminConversation(@Param("userId") Long userId);
}

