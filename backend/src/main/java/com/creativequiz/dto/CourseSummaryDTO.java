package com.creativequiz.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class CourseSummaryDTO {
    private Long id;
    private String title;
    private String description;
    private String level;
    private String imageUrl;
}
