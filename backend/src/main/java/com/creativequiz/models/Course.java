package com.creativequiz.models;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import com.fasterxml.jackson.annotation.JsonIgnore;
import java.sql.Timestamp;
import java.util.ArrayList;
import java.util.List;

import org.hibernate.annotations.Filter;
import org.hibernate.annotations.FilterDef;
import org.hibernate.annotations.ParamDef;
import lombok.ToString;

@Entity
@Table(name = "khoa_hoc")
@Data
@NoArgsConstructor
@ToString(exclude = {"category", "lessons", "quizzes", "company"})
@FilterDef(name = "tenantFilter", parameters = {@ParamDef(name = "companyId", type = Long.class)})
@Filter(name = "tenantFilter", condition = "COALESCE(company_id, -1) = :companyId")
public class Course {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "ten_khoa_hoc")
    private String title;

    @Column(name = "mo_ta", columnDefinition = "TEXT")
    private String description;

    @Column(name = "cap_do")
    private String level;

    @Column(name = "trang_thai")
    private String status = "hoat_dong";

    @Column(name = "hinh_anh", columnDefinition = "VARCHAR(500)")
    private String imageUrl;

    @Column(name = "ngay_tao", insertable = false, updatable = false)
    private Timestamp createdAt;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "category_id")
    private Category category;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "company_id")
    private Company company;

    @OneToMany(mappedBy = "course", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @com.fasterxml.jackson.annotation.JsonIgnoreProperties("course")
    private List<Lesson> lessons = new ArrayList<>();

    @OneToMany(mappedBy = "course", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @com.fasterxml.jackson.annotation.JsonIgnoreProperties("course")
    private List<Quiz> quizzes = new ArrayList<>();

    @Column(name = "is_private", columnDefinition = "boolean default false")
    private Boolean isPrivate = false;

    @Column(name = "require_face_verification", columnDefinition = "boolean default false")
    private Boolean requireFaceVerification = false;
}

