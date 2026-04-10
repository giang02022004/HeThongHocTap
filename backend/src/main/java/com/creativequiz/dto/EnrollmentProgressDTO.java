package com.creativequiz.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.sql.Timestamp;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class EnrollmentProgressDTO {
    private Long courseId;
    private String courseTitle;
    private String courseImageUrl;
    private String categoryName;
    private Timestamp enrolledAt;
    private int progressPercent;
    private Float maxScore;
    private int totalLessons;
    private int completedLessons;
}
