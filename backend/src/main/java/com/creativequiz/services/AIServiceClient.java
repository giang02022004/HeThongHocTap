package com.creativequiz.services;

import com.creativequiz.dto.AIUserContextDTO;
import com.creativequiz.dto.CourseSummaryDTO;
import com.creativequiz.models.User;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.HashMap;
import java.util.Map;

@Service
public class AIServiceClient {

    private final RestTemplate restTemplate = new RestTemplate();

    @Value("${ai.service.url:http://localhost:8000}")
    private String aiServiceUrl;

    public Map<String, Object> getRoadmap(User user, List<CourseSummaryDTO> courses, String performanceSummary) {
        Map<String, Object> request = new HashMap<>();
        AIUserContextDTO context = new AIUserContextDTO(
                user.getId(),
                user.getUsername(),
                user.getLevel() != null ? user.getLevel() : "Cơ bản",
                user.getInterests() != null ? user.getInterests() : "",
                user.getSkills() != null ? user.getSkills() : "",
                user.getJob() != null ? user.getJob() : "Người lao động",
                user.getGoals() != null ? user.getGoals() : "",
                user.getBehaviorSummary() != null ? user.getBehaviorSummary() : "",
                performanceSummary
        );
        request.put("user_context", context);
        request.put("available_courses", courses);

        try {
            return restTemplate.postForObject(aiServiceUrl + "/ai/roadmap", request, Map.class);
        } catch (Exception e) {
            Map<String, Object> error = new HashMap<>();
            error.put("error", "Không thể kết nối với AI Service: " + e.getMessage());
            return error;
        }
    }

    public Map<String, Object> getRecommendations(User user, List<CourseSummaryDTO> courses, String performanceSummary) {
        Map<String, Object> request = new HashMap<>();
        AIUserContextDTO context = new AIUserContextDTO(
                user.getId(),
                user.getUsername(),
                user.getLevel() != null ? user.getLevel() : "Cơ bản",
                user.getInterests() != null ? user.getInterests() : "",
                user.getSkills() != null ? user.getSkills() : "",
                user.getJob() != null ? user.getJob() : "Người lao động",
                user.getGoals() != null ? user.getGoals() : "",
                user.getBehaviorSummary() != null ? user.getBehaviorSummary() : "",
                performanceSummary
        );
        request.put("user_context", context);
        request.put("available_courses", courses);

        try {
            return restTemplate.postForObject(aiServiceUrl + "/ai/recommend", request, Map.class);
        } catch (Exception e) {
            Map<String, Object> error = new HashMap<>();
            error.put("error", "Không thể kết nối với AI Service: " + e.getMessage());
            return error;
        }
    }

    public List<Map<String, Object>> generateQuiz(String content, String lessonTitle) {
        Map<String, Object> request = new HashMap<>();
        request.put("content", content);
        request.put("lesson_title", lessonTitle);

        try {
            return restTemplate.postForObject(aiServiceUrl + "/ai/generate-quiz", request, List.class);
        } catch (Exception e) {
            System.err.println("Lỗi gọi AI generate quiz: " + e.getMessage());
            return List.of();
        }
    }
}
