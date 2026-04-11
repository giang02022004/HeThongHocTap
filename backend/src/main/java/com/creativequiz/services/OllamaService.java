package com.creativequiz.services;

import com.creativequiz.models.AiChatMessage;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;

import java.util.HashMap;
import java.util.Map;

/**
 * OllamaService: Dịch vụ gọi mô hình AI chạy nội bộ trên máy tính (Offline).
 *
 * Ollama cung cấp REST API tại http://localhost:11434 để chạy các model
 * như Llama 3, Gemma, Mistral... hoàn toàn miễn phí và không cần internet.
 *
 * Ưu điểm:
 * - Không giới hạn số lượt gọi (khác Gemini API)
 * - Chạy hoàn toàn offline — dữ liệu không ra ngoài
 * - Miễn phí vĩnh viễn
 */
@Service
public class OllamaService {

    // Địa chỉ API của Ollama chạy trên máy local
    private static final String OLLAMA_BASE_URL = "http://localhost:11434";

    // Tên model đang dùng — phải khớp với tên trong `ollama list`
    private static final String MODEL_NAME = "llama3";

    /**
     * Gửi một prompt đến Ollama và nhận phản hồi dưới dạng chuỗi văn bản.
     *
     * @param prompt  Nội dung câu hỏi / yêu cầu gửi đến AI
     * @param timeout Thời gian tối đa chờ phản hồi (giây) — model lớn có thể chậm
     * @return Chuỗi phản hồi từ AI, hoặc chuỗi rỗng nếu có lỗi
     */
    public String generate(String prompt, int timeout) {
        try {
            RestTemplate restTemplate = new RestTemplate();

            // Thiết lập timeout riêng (model 8B có thể cần 30-60 giây)
            org.springframework.http.client.SimpleClientHttpRequestFactory factory =
                    new org.springframework.http.client.SimpleClientHttpRequestFactory();
            factory.setReadTimeout(timeout * 1000);
            factory.setConnectTimeout(5000);
            restTemplate.setRequestFactory(factory);

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);

            // Cấu trúc request Ollama /api/generate
            // Lưu ý: stream = false để nhận toàn bộ phản hồi một lần
            Map<String, Object> body = new HashMap<>();
            body.put("model", MODEL_NAME);
            body.put("prompt", prompt);
            body.put("stream", false); // Không stream — chờ toàn bộ response

            HttpEntity<Map<String, Object>> request = new HttpEntity<>(body, headers);

            // Gọi API Ollama
            Map<String, Object> response = restTemplate.postForObject(
                    OLLAMA_BASE_URL + "/api/generate", request, Map.class);

            if (response != null && response.get("response") != null) {
                return response.get("response").toString().trim();
            }

        } catch (Exception e) {
            System.err.println("[OllamaService] Lỗi khi gọi Ollama: " + e.getMessage());
        }
        return "";
    }

    /**
     * Gợi ý khóa học bằng AI Ollama.
     *
     * Gửi hồ sơ người dùng và danh sách khóa học cho Llama 3,
     * AI sẽ phân tích và trả về JSON danh sách các khóa phù hợp nhất.
     *
     * @param userInterests  Lĩnh vực quan tâm của người dùng
     * @param userSkills     Trình độ/kỹ năng hiện tại
     * @param userLevel      Cấp độ (Cơ bản / Trung bình / Nâng cao)
     * @param coursesSummary Danh sách khóa học dưới dạng văn bản (ID, tên, mô tả)
     * @return Chuỗi JSON dạng [{courseId, reason}, ...] — có thể parse ngay
     */
    public String recommendCourses(String userInterests, String userSkills,
                                   String userLevel, String coursesSummary) {

        // Prompt được thiết kế kỹ để Llama 3 trả về đúng JSON format
        // QUAN TRỌNG: Nhắc nhở "CHỈ JSON" để tránh AI thêm văn bản thừa
        String prompt = "Bạn là chuyên gia tư vấn giáo dục nghề nghiệp cho công nhân.\n" +
                "Nhiệm vụ: Gợi ý TỐI ĐA 3 khóa học phù hợp nhất cho người dùng này.\n\n" +
                "HỒ SƠ NGƯỜI DÙNG:\n" +
                "- Cấp độ: " + userLevel + "\n" +
                "- Sở thích/ Lĩnh vực: " + userInterests + "\n" +
                "- Kỹ năng hiện tại: " + userSkills + "\n\n" +
                "DANH SÁCH KHÓA HỌC CÓ SẴN:\n" + coursesSummary + "\n\n" +
                "YÊU CẦU QUAN TRỌNG:\n" +
                "1. Chỉ trả về DUY NHẤT một chuỗi JSON Array hợp lệ. KHÔNG có văn bản nào khác.\n" +
                "2. Định dạng bắt buộc:\n" +
                "[{\"courseId\": 1, \"reason\": \"Lý do ngắn gọn bằng tiếng Việt\"}, ...]\n" +
                "3. courseId phải là số nguyên, lấy từ danh sách khóa học bên trên.\n" +
                "4. reason không dài quá 15 từ.\n" +
                "5. BẮT ĐẦU BẰNG '[' VÀ KẾT THÚC BẰNG ']'. KHÔNG giải thích thêm.\n\n" +
                "JSON:";

        // Tăng timeout vì Llama 3 8B có thể mất 30-90 giây để trả lời
        String rawResponse = generate(prompt, 120);

        // Làm sạch response: Llama đôi khi thêm markdown code block
        return rawResponse
                .replaceAll("(?s)```json\\s*", "")
                .replaceAll("(?s)```\\s*", "")
                .trim();
    }
    /**
     * Chat với SmartBuddy tích hợp cả Ngữ cảnh (RAG) và Lịch sử hội thoại (Memory).
     * 
     * @param userMessage Câu hỏi hiện tại
     * @param history     Danh sách tin nhắn gần đây
     * @param context     Ngữ cảnh bài học hiện tại (nếu có)
     * @return Phản hồi từ AI
     */
    public String chatWithContextAndHistory(String userMessage, java.util.List<AiChatMessage> history, String context) {
        StringBuilder promptBuilder = new StringBuilder();
        promptBuilder.append("Bạn là SmartBuddy - Trợ lý học tập thông minh.\n");
        promptBuilder.append("DỮ LIỆU BÀI HỌC (Nếu có): ").append(context != null ? context : "N/A").append("\n\n");
        
        promptBuilder.append("LỊCH SỬ HỘI THOẠI GẦN ĐÂY (Hãy ghi nhớ các thông tin này):\n");
        if (history != null && !history.isEmpty()) {
            for (AiChatMessage msg : history) {
                promptBuilder.append(msg.getRole().equals("user") ? "Người dùng: " : "SmartBuddy: ")
                             .append(msg.getContent()).append("\n");
            }
        } else {
            promptBuilder.append("(Không có lịch sử cũ)\n");
        }
        
        promptBuilder.append("\nCâu hỏi mới nhất: ").append(userMessage).append("\n");
        promptBuilder.append("YÊU CẦU QUAN TRỌNG: Trả lời cực kỳ ngắn gọn, súc tích (TỐI ĐA 3 CÂU). ");
        promptBuilder.append("Đi thẳng vào vấn đề bài học, không chào hỏi rườm rà, không lặp lại câu hỏi. ");
        promptBuilder.append("Nếu không có thông tin trong ngữ cảnh, hãy trả lời theo kiến thức của bạn một cách đơn giản nhất.");

        return generate(promptBuilder.toString(), 100);
    }

    /**
     * Kiểm tra Ollama có đang chạy không.
     *
     * @return true nếu Ollama đang hoạt động tại localhost:11434
     */
    public boolean isRunning() {
        try {
            RestTemplate restTemplate = new RestTemplate();
            org.springframework.http.client.SimpleClientHttpRequestFactory factory =
                    new org.springframework.http.client.SimpleClientHttpRequestFactory();
            factory.setConnectTimeout(2000);
            factory.setReadTimeout(2000);
            restTemplate.setRequestFactory(factory);
            restTemplate.getForObject(OLLAMA_BASE_URL + "/api/tags", String.class);
            return true;
        } catch (Exception e) {
            return false;
        }
    }
}
