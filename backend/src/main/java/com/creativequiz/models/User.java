package com.creativequiz.models;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.sql.Timestamp;
import java.util.List;
import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;

@Entity
@Table(name = "nguoi_dung")
@Data
@NoArgsConstructor
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "ten", unique = true)
    private String username;

    @Column(name = "email", unique = true)
    private String email;

    @JsonIgnore
    @Column(name = "mat_khau")
    private String password;

    @Column(name = "vai_tro")
    private String role;

    @Column(name = "cap_do")
    private String level;

    @Column(name = "so_thich", columnDefinition = "TEXT")
    private String interests;

    @Column(name = "ky_nang", columnDefinition = "TEXT")
    private String skills;

    @Column(name = "cong_viec")
    private String job;

    @Column(name = "muc_tieu", columnDefinition = "TEXT")
    private String goals;

    @Column(name = "phong_cach_hoc")
    private String learningStyle;

    @Column(name = "nhom_tuoi")
    private String ageGroup;

    @Column(name = "tom_tat_hanh_vi", columnDefinition = "TEXT")
    private String behaviorSummary;

    @Column(name = "trang_thai")
    private String status = "hoat_dong";

    @Column(name = "avatar", columnDefinition = "TEXT")
    private String avatar;

    @Column(name = "ai_roadmap", columnDefinition = "TEXT")
    private String aiRoadmap;

    @Column(name = "face_image", columnDefinition = "LONGTEXT")
    private String faceImage; // Dữ liệu ảnh khuôn mặt mẫu (Base64)

    @Column(name = "ngay_tao", insertable = false, updatable = false)
    private Timestamp createdAt;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "company_id")
    private Company company;

    public User(String username, String email, String password) {
        this.username = username;
        this.email = email;
        this.password = password;
    }

    @JsonProperty("roles")
    public List<String> getRoles() {
        if (this.role == null || this.role.isEmpty()) {
            return java.util.Collections.singletonList("ROLE_USER");
        }
        return java.util.Collections.singletonList(this.role);
    }
}
