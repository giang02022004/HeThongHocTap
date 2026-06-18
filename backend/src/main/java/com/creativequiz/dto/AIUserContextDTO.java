package com.creativequiz.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class AIUserContextDTO {
    private Long user_id;
    private String username;
    private String level;
    private String interests;
    private String skills;
    private String job;
    private String goals;
    private String behavior_summary;
    private String performance_summary;
    private String age_group;
}
