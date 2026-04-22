package com.creativequiz.models;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.sql.Timestamp;

@Entity
@Table(name = "tin_nhan_chat")
@Data
@NoArgsConstructor
public class ChatMessage {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "nguoi_gui_id")
    private User sender;

    @ManyToOne
    @JoinColumn(name = "nguoi_nhan_id")
    private User recipient;

    @Column(name = "noi_dung", columnDefinition = "TEXT")
    private String content;

    @Column(name = "ngay_tao")
    private Timestamp createdAt;

    @Column(name = "da_doc", columnDefinition = "BIT(1) DEFAULT 0")
    private Boolean isRead = false;

    @Column(name = "da_thu_hoi", columnDefinition = "BIT(1) DEFAULT 0")
    private Boolean isRecalled = false;

    public ChatMessage(User sender, User recipient, String content) {
        this.sender = sender;
        this.recipient = recipient;
        this.content = content;
        this.createdAt = new Timestamp(System.currentTimeMillis());
        this.isRead = false;
        this.isRecalled = false;
    }

    public boolean isRead() {
        return this.isRead != null && this.isRead;
    }

    public boolean isRecalled() {
        return this.isRecalled != null && this.isRecalled;
    }

    public void setRead(boolean read) {
        this.isRead = read;
    }

    public void setRecalled(boolean recalled) {
        this.isRecalled = recalled;
    }
}


