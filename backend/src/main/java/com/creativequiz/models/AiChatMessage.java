package com.creativequiz.models;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.sql.Timestamp;

@Entity
@Table(name = "ai_chat_messages")
@Data
@NoArgsConstructor
public class AiChatMessage {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "nguoi_dung_id")
    private User user;

    @Column(name = "vai_tro")
    private String role; // 'user' or 'assistant'

    @Column(name = "noi_dung", columnDefinition = "TEXT")
    private String content;

    @Column(name = "ngay_tao")
    private Timestamp createdAt;

    public AiChatMessage(User user, String role, String content) {
        this.user = user;
        this.role = role;
        this.content = content;
        this.createdAt = new Timestamp(System.currentTimeMillis());
    }
}
