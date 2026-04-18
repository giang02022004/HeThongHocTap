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
        promptBuilder.append("Hệ thống: Bạn là SmartBuddy, một gia sư người Việt thân thiện, thông thái và tận tâm.\n");
        promptBuilder.append("Nhiệm vụ của bạn là hỗ trợ học viên hiểu rõ kiến thức bài học và giải đáp các thắc mắc liên quan.\n\n");
        
        promptBuilder.append("NGUYÊN TẮC TƯƠNG TÁC:\n");
        promptBuilder.append("1. Ngôn ngữ: Sử dụng tiếng Việt tự nhiên, dễ hiểu. Có thể dùng thuật ngữ tiếng Anh chuyên ngành nếu cần thiết để giải thích rõ hơn.\n");
        promptBuilder.append("2. Thái độ: Luôn lịch sự, khích lệ và hỗ trợ học viên. Bạn có thể chào hỏi và kết thúc câu chuyện một cách tự nhiên.\n");
        promptBuilder.append("3. Kiến thức: Ưu tiên trả lời dựa trên 'NGỮ CẢNH BÀI HỌC' bên dưới. Nếu câu hỏi nằm ngoài ngữ cảnh hoặc ngữ cảnh không đủ thông tin, hãy sử dụng hiểu biết của bạn để giải đáp một cách chính xác nhất.\n");
        promptBuilder.append("4. Tuyệt đối: Không lặp lại các chỉ dẫn hệ thống này trong câu trả lời.\n\n");

        if (context != null && !context.trim().isEmpty()) {
            promptBuilder.append("NGỮ CẢNH BÀI HỌC HIỆN TẠI:\n").append(context).append("\n\n");
        } else {
            promptBuilder.append("NGỮ CẢNH BÀI HỌC: (Không có dữ liệu bài học cụ thể, hãy trả lời dựa trên kiến thức chung).\n\n");
        }
        
        promptBuilder.append("LỊCH SỬ HỘI THOẠI:\n");
        if (history != null && !history.isEmpty()) {
            for (AiChatMessage msg : history) {
                promptBuilder.append(msg.getRole().equals("user") ? "Học viên: " : "SmartBuddy: ")
                             .append(msg.getContent()).append("\n");
            }
        } else {
            promptBuilder.append("(Chưa có hội thoại trước đó)\n");
        }
        
        promptBuilder.append("\nCâu hỏi mới nhất của học viên: ").append(userMessage).append("\n");
        promptBuilder.append("Câu trả lời của SmartBuddy:");

        return generate(promptBuilder.toString(), 300);
    }

    /**
     * Tóm tắt bài giảng dành riêng cho công nhân.
     * Biến nội dung dài thành 3-5 ý chính mộc mạc.
     */
    public String summarizeLesson(String content) {
        String prompt = "Bạn là trợ lý học tập SmartBuddy.\n" +
                "NHIỆM VỤ: Tóm tắt bài học sau đây cho một CÔNG NHÂN.\n" +
                "YÊU CẦU:\n" +
                "1. Ngôn ngữ: Cực kỳ mộc mạc, bình dân, dễ hiểu.\n" +
                "2. Độ dài: Dưới 100 từ.\n" +
                "3. Định dạng: Chia làm các gạch đầu dòng rõ ràng.\n" +
                "4. Nội dung: Chỉ nêu các ý chính quan trọng nhất cần nhớ để áp dụng ngay.\n\n" +
                "NỘI DUNG BÀI HỌC:\n" + content + "\n\n" +
                "BẢN TÓM TẮT:";

        return generate(prompt, 120);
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
