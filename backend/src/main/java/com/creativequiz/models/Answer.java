package com.creativequiz.models;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "dap_an")
@Data
@NoArgsConstructor
public class Answer {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "cau_hoi_id")
    @JsonIgnore
    private Question question;

    @Column(name = "noi_dung")
    private String text;

    @Column(name = "la_dung")
    private Boolean isCorrect;

    @Column(name = "giai_thich", columnDefinition = "TEXT")
    private String explanation;
}
