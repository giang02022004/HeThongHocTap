package com.creativequiz.models;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.UpdateTimestamp;
import java.sql.Timestamp;

@Entity
@Table(name = "quiz_nhap")
@Data
@NoArgsConstructor
public class QuizDraft {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "nguoi_dung_id")
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "bai_kiem_tra_id")
    private Quiz quiz;

    @Column(name = "du_lieu_nhap", columnDefinition = "LONGTEXT")
    private String duLieuNhap;

    @UpdateTimestamp
    @Column(name = "ngay_cap_nhat")
    private Timestamp ngayCapNhat;
}
