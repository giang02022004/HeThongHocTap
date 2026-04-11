package com.creativequiz.services;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Comparator;
import com.creativequiz.models.AiChatMessage;

@Service
public class AiService {

    @Value("${gemini.api.key}")
    private String apiKey;

    private static final String GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=";

    public String summarize(String text) {
        String url = GEMINI_API_URL + apiKey;
        RestTemplate restTemplate = new RestTemplate();
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        Map<String, Object> body = new HashMap<>();
        Map<String, Object> part = new HashMap<>();
        part.put("text", createPrompt(text));
        Map<String, Object> content = new HashMap<>();
        content.put("parts", List.of(part));
        body.put("contents", List.of(content));

        HttpEntity<Map<String, Object>> request = new HttpEntity<>(body, headers);
        try {
            Map<String, Object> response = restTemplate.postForObject(url, request, Map.class);
            return extractTextFromResponse(response);
        } catch (Exception e) {
            return "Lỗi khi gọi AI: " + e.getMessage();
        }
    }

    public String generateQuestions(String lessonContent) {
        String url = GEMINI_API_URL + apiKey;
        RestTemplate restTemplate = new RestTemplate();
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        String prompt = "Bạn là một chuyên gia soạn thảo đề thi giáo dục.\n" +
                "Dựa trên nội dung bài học dưới đây, hãy tạo ra 5 câu hỏi trắc nghiệm khách quan.\n" +
                "Yêu cầu QUAN TRỌNG:\n" +
                "1. Trả về DUY NHẤT một chuỗi JSON array hợp lệ. Không được có bất kỳ văn bản giải thích nào bên ngoài mã JSON.\n" +
                "2. Cấu trúc JSON phải chính xác như sau:\n" +
                "[\n" +
                "  {\n" +
                "    \"text\": \"Nội dung câu hỏi?\",\n" +
                "    \"difficulty\": \"Dễ/Trung bình/Khó\",\n" +
                "    \"type\": \"SINGLE_CHOICE\",\n" +
                "    \"options\": [\n" +
                "      {\"text\": \"Đáp án A\", \"isCorrect\": true, \"explanation\": \"Giải thích tại sao đúng\"},\n" +
                "      {\"text\": \"Đáp án B\", \"isCorrect\": false, \"explanation\": \"Tại sao sai\"},\n" +
                "      {\"text\": \"Đáp án C\", \"isCorrect\": false, \"explanation\": \"Tại sao sai\"},\n" +
                "      {\"text\": \"Đáp án D\", \"isCorrect\": false, \"explanation\": \"Tại sao sai\"}\n" +
                "    ]\n" +
                "  }\n" +
                "]\n" +
                "3. Ngôn ngữ câu hỏi: Tiếng Việt.\n" +
                "4. Nội dung bài học:\n" + lessonContent;

        Map<String, Object> body = new HashMap<>();
        Map<String, Object> part = new HashMap<>();
        part.put("text", prompt);
        Map<String, Object> content = new HashMap<>();
        content.put("parts", List.of(part));
        body.put("contents", List.of(content));

        HttpEntity<Map<String, Object>> request = new HttpEntity<>(body, headers);
        try {
            Map<String, Object> response = restTemplate.postForObject(url, request, Map.class);
            String rawJson = extractTextFromResponse(response);
            return rawJson.replaceAll("```json", "").replaceAll("```", "").trim();
        } catch (Exception e) {
            return "[]";
        }
    }

    public String recommendCourses(String userInterests, String userSkills, String userLevel, String coursesSummary) {
        String url = GEMINI_API_URL + apiKey;
        RestTemplate restTemplate = new RestTemplate();
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        String prompt = "Bạn là một chuyên gia tư vấn giáo dục và định hướng nghề nghiệp.\n" +
                "Dựa trên hồ sơ người dùng và danh sách các khóa học dưới đây, hãy đưa ra tối đa 3 gợi ý khóa học phù hợp nhất.\n" +
                "Hồ sơ người dùng:\n" +
                "- Cấp độ: " + userLevel + "\n" +
                "- Sở thích: " + userInterests + "\n" +
                "- Trình độ hiện tại: " + userSkills + "\n\n" +
                "Danh sách các khóa học:\n" + coursesSummary + "\n\n" +
                "Yêu cầu QUAN TRỌNG:\n" +
                "1. Trả về DUY NHẤT một chuỗi JSON array hợp lệ. Không có văn bản giải thích bên ngoài.\n" +
                "2. Mỗi đối tượng trong JSON phải bao gồm:\n" +
                "   - \"courseId\": ID của khóa học (kiểu Number).\n" +
                "   - \"reason\": Một câu ngắn gọn (Tiếng Việt) giải thích tại sao khóa học này lại phù hợp (VD: 'Khóa học này giúp bạn nâng cao kỹ năng Hàn mà bạn đang quan tâm').\n" +
                "3. Định dạng trả về:\n" +
                "[{\"courseId\": 1, \"reason\": \"Giải thích...\"}, ...]";

        Map<String, Object> body = new HashMap<>();
        Map<String, Object> part = new HashMap<>();
        part.put("text", prompt);
        Map<String, Object> content = new HashMap<>();
        content.put("parts", List.of(part));
        body.put("contents", List.of(content));

        HttpEntity<Map<String, Object>> request = new HttpEntity<>(body, headers);
        try {
            Map<String, Object> response = restTemplate.postForObject(url, request, Map.class);
            String rawJson = extractTextFromResponse(response);
            return rawJson.replaceAll("```json", "").replaceAll("```", "").trim();
        } catch (Exception e) {
            return "[]";
        }
    }

    private String createPrompt(String text) {
        return "Bạn là một trợ lý tóm tắt thông tin thông minh.\n" +
               "Hãy tóm tắt đoạn văn bản dưới đây thành 3-5 gạch đầu dòng ngắn gọn bằng ngôn ngữ bình dân, dễ hiểu.\n" +
               "Đoạn văn bản cần tóm tắt:\n" + text;
    }

    public String chatWithContextAndHistory(String userMessage, List<AiChatMessage> history, String context) {
        String url = GEMINI_API_URL + apiKey;
        RestTemplate restTemplate = new RestTemplate();
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        StringBuilder promptBuilder = new StringBuilder();
        promptBuilder.append("Bạn là SmartBuddy - Trợ lý học tập thông minh.\n");
        promptBuilder.append("YÊU CẦU QUAN TRỌNG: Trả lời cực kỳ ngắn gọn, súc tích (TỐI ĐA 3 CÂU). Đi thẳng vào vấn đề.\n");
        promptBuilder.append("DỮ LIỆU BÀI HỌC (Nếu có): ").append(context != null ? context : "N/A").append("\n\n");
        
        promptBuilder.append("LỊCH SỬ HỘI THOẠI:\n");
        if (history != null) {
            for (AiChatMessage msg : history) {
                promptBuilder.append(msg.getRole().equals("user") ? "Người dùng: " : "SmartBuddy: ")
                             .append(msg.getContent()).append("\n");
            }
        }
        
        promptBuilder.append("\nCâu hỏi mới nhất: ").append(userMessage);

        Map<String, Object> body = new HashMap<>();
        Map<String, Object> part = new HashMap<>();
        part.put("text", promptBuilder.toString());
        Map<String, Object> content = new HashMap<>();
        content.put("parts", List.of(part));
        body.put("contents", List.of(content));

        HttpEntity<Map<String, Object>> request = new HttpEntity<>(body, headers);
        try {
            Map<String, Object> response = restTemplate.postForObject(url, request, Map.class);
            return extractTextFromResponse(response);
        } catch (Exception e) {
            return "Xin lỗi, hiện tại tôi đang gặp chút trục trặc nhỏ trong việc xử lý tin nhắn.";
        }
    }

    private String extractTextFromResponse(Map<String, Object> response) {
        try {
            List candidates = (List) response.get("candidates");
            Map firstCandidate = (Map) candidates.get(0);
            Map content = (Map) firstCandidate.get("content");
            List parts = (List) content.get("parts");
            Map firstPart = (Map) parts.get(partSize(parts));
            return firstPart.get("text").toString();
        } catch (Exception e) {
            return "Không thể trích xuất kết quả từ AI.";
        }
    }
    
    private int partSize(List parts) {
        return parts.size() - 1;
    }
}
