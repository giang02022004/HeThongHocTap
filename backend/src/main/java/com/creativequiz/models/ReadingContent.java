package com.creativequiz.models;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import com.fasterxml.jackson.annotation.JsonIgnore;

@Entity
@Table(name = "noi_dung_doc")
@Data
@NoArgsConstructor
public class ReadingContent {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "bai_hoc_id")
    @JsonIgnore
    private Lesson lesson;

    @Column(name = "noi_dung", columnDefinition = "TEXT")
    private String content;
}
