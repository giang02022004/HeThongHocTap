package com.creativequiz.models;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.ToString;

@Entity
@Table(name = "tien_do_hoc")
@Data
@NoArgsConstructor
@ToString(exclude = {"user", "lesson"})
public class LearningProgress {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "nguoi_dung_id")
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "bai_hoc_id")
    private Lesson lesson;

    @Column(name = "da_xem_video")
    private Boolean watchedVideo = false;

    @Column(name = "da_lam_quiz")
    private Boolean doneQuiz = false;

    @Column(name = "thoi_gian_xem")
    private Integer watchTime = 0;
}
