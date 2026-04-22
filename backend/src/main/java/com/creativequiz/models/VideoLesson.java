package com.creativequiz.models;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import com.fasterxml.jackson.annotation.JsonIgnore;

@Entity
@Table(name = "video_bai_hoc")
@Data
@NoArgsConstructor
@com.fasterxml.jackson.annotation.JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class VideoLesson {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "bai_hoc_id")
    @JsonIgnore
    private Lesson lesson;

    @Column(name = "tieu_de")
    private String title;

    @Column(name = "url_video", columnDefinition = "VARCHAR(500)")
    private String url;

    @Column(name = "thumbnail", columnDefinition = "VARCHAR(500)")
    private String thumbnail;

    @Column(name = "thoi_luong")
    private Integer duration;
}
