package com.creativequiz.dto;

import java.util.List;
import java.util.Map;

/**
 * Tổng hợp toàn bộ tín hiệu hành vi của user để gửi đến Python AI Service.
 */
public class UserSignalDTO {

    // --- User Profile ---
    private Long id;
    private String username;
    private String level;
    private String interests;
    private String skills;
    private String job;
    private String goals;
    private String ageGroup;

    // --- Layer 1: Skill Gap ---
    /** {categoryName -> avgScore} — null nghĩa là chưa từng học category đó */
    private Map<String, Double> skillScores;

    // --- Layer 2 & 3 inputs ---
    private List<CourseSignalDTO> availableCourses;
    private List<CompanyEnrollmentDTO> companyEnrollments;
    private List<Long> userEnrolledIds;
    private int topN = 6;

    // ── Constructors ──────────────────────────────────────────────────────────
    public UserSignalDTO() {}

    // ── Getters & Setters ─────────────────────────────────────────────────────
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }

    public String getLevel() { return level; }
    public void setLevel(String level) { this.level = level; }

    public String getInterests() { return interests; }
    public void setInterests(String interests) { this.interests = interests; }

    public String getSkills() { return skills; }
    public void setSkills(String skills) { this.skills = skills; }

    public String getJob() { return job; }
    public void setJob(String job) { this.job = job; }

    public String getGoals() { return goals; }
    public void setGoals(String goals) { this.goals = goals; }

    public String getAgeGroup() { return ageGroup; }
    public void setAgeGroup(String ageGroup) { this.ageGroup = ageGroup; }

    public Map<String, Double> getSkillScores() { return skillScores; }
    public void setSkillScores(Map<String, Double> skillScores) { this.skillScores = skillScores; }

    public List<CourseSignalDTO> getAvailableCourses() { return availableCourses; }
    public void setAvailableCourses(List<CourseSignalDTO> availableCourses) { this.availableCourses = availableCourses; }

    public List<CompanyEnrollmentDTO> getCompanyEnrollments() { return companyEnrollments; }
    public void setCompanyEnrollments(List<CompanyEnrollmentDTO> companyEnrollments) { this.companyEnrollments = companyEnrollments; }

    public List<Long> getUserEnrolledIds() { return userEnrolledIds; }
    public void setUserEnrolledIds(List<Long> userEnrolledIds) { this.userEnrolledIds = userEnrolledIds; }

    public int getTopN() { return topN; }
    public void setTopN(int topN) { this.topN = topN; }

    // ── Inner DTOs ────────────────────────────────────────────────────────────

    public static class CourseSignalDTO {
        private Long id;
        private String title;
        private String description;
        private String level;
        private String category;
        private String imageUrl;

        public CourseSignalDTO() {}
        public CourseSignalDTO(Long id, String title, String description, String level, String category, String imageUrl) {
            this.id = id; this.title = title; this.description = description;
            this.level = level; this.category = category; this.imageUrl = imageUrl;
        }

        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }
        public String getTitle() { return title; }
        public void setTitle(String title) { this.title = title; }
        public String getDescription() { return description; }
        public void setDescription(String description) { this.description = description; }
        public String getLevel() { return level; }
        public void setLevel(String level) { this.level = level; }
        public String getCategory() { return category; }
        public void setCategory(String category) { this.category = category; }
        public String getImageUrl() { return imageUrl; }
        public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
    }

    public static class CompanyEnrollmentDTO {
        @com.fasterxml.jackson.annotation.JsonProperty("user_id")
        private Long userId;
        
        @com.fasterxml.jackson.annotation.JsonProperty("course_ids")
        private List<Long> courseIds;

        public CompanyEnrollmentDTO() {}
        public CompanyEnrollmentDTO(Long userId, List<Long> courseIds) {
            this.userId = userId; this.courseIds = courseIds;
        }

        public Long getUserId() { return userId; }
        public void setUserId(Long userId) { this.userId = userId; }
        public List<Long> getCourseIds() { return courseIds; }
        public void setCourseIds(List<Long> courseIds) { this.courseIds = courseIds; }
    }
}
