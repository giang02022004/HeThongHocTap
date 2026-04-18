package com.creativequiz.security.services;

import com.creativequiz.models.User;
import com.fasterxml.jackson.annotation.JsonIgnore;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import java.util.Collection;
import java.util.List;
import java.util.Objects;
import java.util.stream.Collectors;

public class UserDetailsImpl implements UserDetails {
  private static final long serialVersionUID = 1L;

  private Long id;
  private String username;
  private String email;

  @JsonIgnore
  private String password;

  private String job;
  private String goals;
  private String learningStyle;
  private String behaviorSummary;

  private Collection<? extends GrantedAuthority> authorities;

  public UserDetailsImpl(Long id, String username, String email, String password,
      String job, String goals, String learningStyle, String behaviorSummary,
      Collection<? extends GrantedAuthority> authorities) {
    this.id = id;
    this.username = username;
    this.email = email;
    this.password = password;
    this.job = job;
    this.goals = goals;
    this.learningStyle = learningStyle;
    this.behaviorSummary = behaviorSummary;
    this.authorities = authorities;
  }

  public static UserDetailsImpl build(User user) {
    String roleName = user.getRole() != null ? user.getRole() : "USER";
    if (!roleName.startsWith("ROLE_")) {
        roleName = "ROLE_" + roleName;
    }
    List<GrantedAuthority> authorities = java.util.Collections.singletonList(new SimpleGrantedAuthority(roleName));

    return new UserDetailsImpl(
        user.getId(), 
        user.getUsername(), 
        user.getEmail(),
        user.getPassword(), 
        user.getJob(),
        user.getGoals(),
        user.getLearningStyle(),
        user.getBehaviorSummary(),
        authorities);
  }

  @Override
  public Collection<? extends GrantedAuthority> getAuthorities() {
    return authorities;
  }

  public Long getId() {
    return id;
  }

  public String getEmail() {
    return email;
  }

  @Override
  public String getPassword() {
    return password;
  }

  @Override
  public String getUsername() {
    return username;
  }

  public String getJob() {
    return job;
  }

  public String getGoals() {
    return goals;
  }

  public String getLearningStyle() {
    return learningStyle;
  }

  public String getBehaviorSummary() {
    return behaviorSummary;
  }

  @Override
  public boolean isAccountNonExpired() {
    return true;
  }

  @Override
  public boolean isAccountNonLocked() {
    return true;
  }

  @Override
  public boolean isCredentialsNonExpired() {
    return true;
  }

  @Override
  public boolean isEnabled() {
    return true;
  }

  @Override
  public boolean equals(Object o) {
    if (this == o)
      return true;
    if (o == null || getClass() != o.getClass())
      return false;
    UserDetailsImpl user = (UserDetailsImpl) o;
    return Objects.equals(id, user.id);
  }
}
