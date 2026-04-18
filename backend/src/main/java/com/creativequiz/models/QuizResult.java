package com.creativequiz.models;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.ToString;
import org.hibernate.annotations.CreationTimestamp;
import java.sql.Timestamp;

@Entity
@Table(name = "ket_qua")
@Data
@NoArgsConstructor
@ToString(exclude = {"user", "quiz"})
public class QuizResult {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "nguoi_dung_id")
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "bai_kiem_tra_id")
    private Quiz quiz;

    @Column(name = "diem")
    private Float score;

    @Column(name = "cap_do", length = 50)
    private String level;

    @Column(name = "thoi_gian_lam")
    private Integer timeTaken;

    @CreationTimestamp
    @Column(name = "ngay_nop", updatable = false)
    private Timestamp submittedAt;
}
