package com.creativequiz.dto;

import com.creativequiz.models.ChatMessage;
import java.sql.Timestamp;

/**
 * A lightweight DTO for ChatMessage to avoid Jackson serialization
 * issues with Lombok boolean fields (isXxx) and large User fields (aiRoadmap etc.)
 */
public class ChatMessageDTO {

    public Long id;
    public UserInfo sender;
    public UserInfo recipient;
    public String content;
    public Timestamp createdAt;
    public boolean read;
    public boolean recalled;

    /** Minimal user info embedded in each message */
    public static class UserInfo {
        public Long id;
        public String username;
        public String email;
        public String avatar;
        public String role;

        public UserInfo(com.creativequiz.models.User u) {
            if (u == null) return;
            this.id       = u.getId();
            this.username = u.getUsername();
            this.email    = u.getEmail();
            this.avatar   = u.getAvatar();
            this.role     = u.getRole();
        }
    }

    public ChatMessageDTO(ChatMessage m) {
        this.id        = m.getId();
        this.sender    = m.getSender()    != null ? new UserInfo(m.getSender())    : null;
        this.recipient = m.getRecipient() != null ? new UserInfo(m.getRecipient()) : null;
        this.content   = m.getContent();
        this.createdAt = m.getCreatedAt();
        this.read      = m.isRead();
        this.recalled  = m.isRecalled();
    }
}
