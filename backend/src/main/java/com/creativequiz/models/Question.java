package com.creativequiz.models;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "cau_hoi")
@Data
@NoArgsConstructor
public class Question {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "bai_kiem_tra_id")
    @JsonIgnore
    private Quiz quiz;

    @Column(name = "noi_dung", columnDefinition = "TEXT")
    private String text;

    @Column(name = "do_kho")
    private String difficulty;

    @Column(name = "muc_do_ai")
    private String aiLevel;

    @Column(name = "loai_cau_hoi")
    private String type = "SINGLE_CHOICE"; // SINGLE_CHOICE, MULTIPLE_CHOICE, TRUE_FALSE

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "bai_hoc_id")
    @JsonIgnore
    private Lesson lesson;

    @com.fasterxml.jackson.annotation.JsonProperty("lessonId")
    public Long getLessonId() {
        return lesson != null ? lesson.getId() : null;
    }

    @OneToMany(mappedBy = "question", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    private List<Answer> options = new ArrayList<>();
}
