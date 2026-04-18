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
  private String learningStyle;
  private String behaviorSummary;

  public JwtResponse(String accessToken, Long id, String username, String email, List<String> roles,
                    String job, String goals, String learningStyle, String behaviorSummary) {
    this.token = accessToken;
    this.id = id;
    this.username = username;
    this.email = email;
    this.roles = roles;
    this.job = job;
    this.goals = goals;
    this.learningStyle = learningStyle;
    this.behaviorSummary = behaviorSummary;
  }
}
