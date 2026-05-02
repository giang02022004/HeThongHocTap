package com.creativequiz.models;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.sql.Timestamp;

@Entity
@Table(name = "cong_ty")
@Data
@NoArgsConstructor
public class Company {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "ten_cong_ty", nullable = false)
    private String name;

    @Column(name = "ten_mien_phu", unique = true)
    private String subdomain;

    @Column(name = "logo_url", columnDefinition = "VARCHAR(500)")
    private String logoUrl;

    @Column(name = "mau_chu_dao")
    private String themeColor;

    @Column(name = "trang_thai")
    private String status = "hoat_dong";

    @Column(name = "custom_jobs", columnDefinition = "TEXT")
    private String customJobs;

    @Column(name = "custom_skills", columnDefinition = "TEXT")
    private String customSkills;

    @Column(name = "custom_goals", columnDefinition = "TEXT")
    private String customGoals;

    @Column(name = "custom_interests", columnDefinition = "TEXT")
    private String customInterests;

    @Column(name = "ngay_tao", insertable = false, updatable = false)
    private Timestamp createdAt;

    public Company(String name) {
        this.name = name;
    }
}
