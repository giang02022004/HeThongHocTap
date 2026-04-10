package com.creativequiz.models;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.sql.Timestamp;

@Entity
@Table(name = "goi_y_hoc_tap")
@Data
@NoArgsConstructor
public class StudyRecommendation {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "nguoi_dung_id")
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "khoa_hoc_id")
    private Course course;

    @Column(name = "ly_do")
    private String reason;

    @Column(name = "ngay_goi_y", insertable = false, updatable = false)
    private Timestamp recommendedAt;
}
