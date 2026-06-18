package com.creativequiz.payload.response;

import lombok.Data;
import java.util.List;

@Data
public class JwtResponse {
  private String token;
  private String type = "Bearer";
  private Long id;
  private String username;
  private String email;
  private List<String> roles;
  private String job;
  private String goals;
  private String interests;
  private String skills;
  private String level;
  private String learningStyle;
  private String behaviorSummary;
  private Long companyId;
  private String companyName;
  private String companyLogo;
  private String companyTheme;
  private String faceImage;
  private String ageGroup;

  public JwtResponse(String accessToken, Long id, String username, String email, List<String> roles,
                    String job, String goals, String interests, String skills, String level,
                    String learningStyle, String behaviorSummary, Long companyId,
                    String companyName, String companyLogo, String companyTheme, String faceImage, String ageGroup) {
    this.token = accessToken;
    this.id = id;
    this.username = username;
    this.email = email;
    this.roles = roles;
    this.job = job;
    this.goals = goals;
    this.interests = interests;
    this.skills = skills;
    this.level = level;
    this.learningStyle = learningStyle;
    this.behaviorSummary = behaviorSummary;
    this.companyId = companyId;
    this.companyName = companyName;
    this.companyLogo = companyLogo;
    this.companyTheme = companyTheme;
    this.faceImage = faceImage;
    this.ageGroup = ageGroup;
  }
}
