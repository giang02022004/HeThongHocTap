package com.creativequiz.models;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.sql.Timestamp;

@Entity
@Table(name = "danh_gia_nang_luc")
@Data
@NoArgsConstructor
public class AiEvaluation {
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

    @Column(name = "cap_do")
    private String level;

    @Column(name = "ngay_danh_gia", insertable = false, updatable = false)
    private Timestamp evaluatedAt;
}
