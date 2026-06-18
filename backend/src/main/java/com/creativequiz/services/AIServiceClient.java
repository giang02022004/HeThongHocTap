package com.creativequiz.services;

import com.creativequiz.dto.AIUserContextDTO;
import com.creativequiz.dto.CourseSummaryDTO;
import com.creativequiz.models.User;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.HashMap;
import java.util.Map;

@Service
public class AIServiceClient {

    private static final Logger logger = LoggerFactory.getLogger(AIServiceClient.class);
    private final RestTemplate restTemplate;

    public AIServiceClient() {
        org.springframework.http.client.SimpleClientHttpRequestFactory factory = new org.springframework.http.client.SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(5000); // 5s to connect
        factory.setReadTimeout(180000);  // 180s to read (AI with large prompt can be slow)
        this.restTemplate = new RestTemplate(factory);
    }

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
                performanceSummary,
                user.getAgeGroup() != null ? user.getAgeGroup() : ""
        );
        request.put("user_context", context);
        request.put("available_courses", courses);

        try {
            String rawResponse = restTemplate.postForObject(aiServiceUrl + "/ai/roadmap", request, String.class);
            try {
                return new com.fasterxml.jackson.databind.ObjectMapper().readValue(rawResponse, Map.class);
            } catch (Exception e) {
                logger.error("Failed to parse AI Roadmap response: {}", rawResponse);
                Map<String, Object> error = new HashMap<>();
                error.put("error", "Lỗi parse JSON từ AI.");
                return error;
            }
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
                performanceSummary,
                user.getAgeGroup() != null ? user.getAgeGroup() : ""
        );
        request.put("user_context", context);
        request.put("available_courses", courses);

        try {
            String rawResponse = restTemplate.postForObject(aiServiceUrl + "/ai/recommend", request, String.class);
            // System.out.println("[AIServiceClient] Raw AI Recommend: " + rawResponse);
            try {
                com.fasterxml.jackson.databind.JsonNode node = new com.fasterxml.jackson.databind.ObjectMapper().readTree(rawResponse);
                Map<String, Object> result = new HashMap<>();
                if (node.isObject()) {
                    return new com.fasterxml.jackson.databind.ObjectMapper().convertValue(node, Map.class);
                } else if (node.isArray()) {
                    // Nếu AI trả về mảng trực tiếp, bọc nó lại thành dict
                    List<Object> ids = new com.fasterxml.jackson.databind.ObjectMapper().convertValue(node, List.class);
                    result.put("recommended_ids", ids);
                    result.put("reason", "Gợi ý tự động từ AI.");
                    return result;
                }
                return result;
            } catch (Exception e) {
                logger.error("[AIServiceClient] Failed to parse AI Recommend response: {}. Error: {}", rawResponse, e.getMessage());
                return null;
            }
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

    public Map<String, Object> getVisionAnalysis(String prompt, String imageBase64) {
        Map<String, Object> request = new HashMap<>();
        request.put("prompt", prompt);
        request.put("image_base64", imageBase64);

        try {
            return restTemplate.postForObject(aiServiceUrl + "/ai/vision", request, Map.class);
        } catch (Exception e) {
            Map<String, Object> error = new HashMap<>();
            error.put("error", "Không thể kết nối với AI Vision Service: " + e.getMessage());
            return error;
        }
    }

    public Map<String, Object> verifyFace(String storedImage, String capturedImage) {
        Map<String, Object> request = new HashMap<>();
        request.put("img1_base64", storedImage);
        request.put("img2_base64", capturedImage);

        try {
            return restTemplate.postForObject(aiServiceUrl + "/ai/face-verify", request, Map.class);
        } catch (Exception e) {
            Map<String, Object> error = new HashMap<>();
            error.put("error", "Không thể kết nối với AI Face Service: " + e.getMessage());
            error.put("verified", false);
            return error;
        }
    }

    public Map<String, Object> chatWithOllama(String message, String context, List<Map<String, Object>> availableCourses) {
        Map<String, Object> request = new HashMap<>();
        request.put("message", message);
        request.put("context", context);
        if (availableCourses != null) {
            request.put("available_courses", availableCourses);
        }

        try {
            Map<String, Object> response = restTemplate.postForObject(aiServiceUrl + "/ai/chat", request, Map.class);
            return response;
        } catch (Exception e) {
            return Map.of("response", "Lỗi kết nối AI (Ollama): " + e.getMessage());
        }
    }
}
