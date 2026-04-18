package com.creativequiz.models;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.ToString;
import java.sql.Timestamp;

@Entity
@Table(name = "dang_ky_khoa_hoc")
@Data
@NoArgsConstructor
@ToString(exclude = {"user", "course"})
public class Enrollment {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "nguoi_dung_id")
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "khoa_hoc_id")
    private Course course;

    @Column(name = "ngay_dang_ky", insertable = false, updatable = false)
    private Timestamp enrolledAt;
}
