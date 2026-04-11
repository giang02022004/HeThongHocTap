package com.creativequiz.controllers;

import com.creativequiz.models.AiChatMessage;
import com.creativequiz.models.Lesson;
import com.creativequiz.models.User;
import com.creativequiz.repository.AiChatMessageRepository;
import com.creativequiz.repository.LessonRepository;
import com.creativequiz.repository.UserRepository;
import com.creativequiz.security.services.UserDetailsImpl;
import com.creativequiz.services.OllamaService;
import com.creativequiz.services.AiService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.sql.Timestamp;
import java.util.*;

@CrossOrigin(origins = "*", maxAge = 3600)
@RestController
@RequestMapping("/api/ai")
public class AiController {

    @Autowired
    private OllamaService ollamaService;

    @Autowired
    private LessonRepository lessonRepository;

    @Autowired
    private AiChatMessageRepository aiChatRepo;

    @Autowired
    private UserRepository userRepository;

    private static final int MEMORY_DAYS = 10;
    private static final int HISTORY_LIMIT = 10;

    @GetMapping("/history")
    public ResponseEntity<?> getHistory(@AuthenticationPrincipal UserDetailsImpl currentUser) {
        if (currentUser == null) return ResponseEntity.status(401).body("Chưa đăng nhập!");

        Timestamp startDate = new Timestamp(System.currentTimeMillis() - (MEMORY_DAYS * 24L * 60 * 60 * 1000));
        List<AiChatMessage> history = aiChatRepo.findByUserIdAndCreatedAtAfterOrderByCreatedAtAsc(currentUser.getId(), startDate);
        
        return ResponseEntity.ok(history);
    }

    @PostMapping("/chat")
    public ResponseEntity<?> chat(
            @RequestBody Map<String, Object> request,
            @AuthenticationPrincipal UserDetailsImpl currentUser) {
        
        if (currentUser == null) return ResponseEntity.status(401).body("Chưa đăng nhập!");

        String messageContent = (String) request.get("message");
        Object lessonIdObj = request.get("lessonId");

        if (messageContent == null || messageContent.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Message cannot be empty"));
        }

        // 1. Tìm User thực tế từ DB
        User user = userRepository.findById(currentUser.getId()).orElse(null);
        if (user == null) return ResponseEntity.status(404).body("Không tìm thấy người dùng!");

        // 3. Lấy ngữ cảnh bài học (nếu có)
        String context = "";
        if (lessonIdObj != null) {
            try {
                Long lessonId = Long.valueOf(lessonIdObj.toString());
                Optional<Lesson> lesson = lessonRepository.findById(lessonId);
                if (lesson.isPresent()) {
                    context = "Nội dung bài học [" + lesson.get().getTitle() + "]: " + lesson.get().getContent();
                }
            } catch (Exception e) {}
        }

        // 4. Lấy lịch sử chat trong 10 ngày gần nhất (giới hạn 10 tin gần đây nhất làm bộ nhớ)
        Timestamp startDate = new Timestamp(System.currentTimeMillis() - (MEMORY_DAYS * 24L * 60 * 60 * 1000));
        List<AiChatMessage> recentHistory = aiChatRepo.findRecentMessagesWithLimit(currentUser.getId(), startDate, HISTORY_LIMIT);
        
        // KIỂM TRA TRÙNG LẶP (Deduplication):
        // Chuẩn hóa tin nhắn để so sánh chính xác hơn
        String normalizedInput = messageContent.trim().replaceAll("\\s+", " ");
        
        if (!recentHistory.isEmpty()) {
            // Thử tìm tin nhắn cuối cùng của User trong history
            AiChatMessage lastUserMsg = null;
            AiChatMessage lastAiMsg = null;
            
            for (int i = 0; i < recentHistory.size(); i++) {
                AiChatMessage msg = recentHistory.get(i);
                if (msg.getRole().equals("user") && lastUserMsg == null) {
                    lastUserMsg = msg;
                    // AI message đi kèm thường sẽ nằm ngay trước User message trong danh sách DESC (index i-1)
                    if (i > 0 && recentHistory.get(i-1).getRole().equals("assistant")) {
                        lastAiMsg = recentHistory.get(i-1);
                    }
                    break;
                }
            }

            if (lastUserMsg != null && lastAiMsg != null) {
                String lastContent = lastUserMsg.getContent().trim().replaceAll("\\s+", " ");
                if (lastContent.equalsIgnoreCase(normalizedInput)) {
                    return ResponseEntity.ok(Map.of("response", lastAiMsg.getContent()));
                }
            }
        }

        // Cần đảo ngược danh sách vì query lấy ORDER BY DESC cho history context
        List<AiChatMessage> historyForAI = new ArrayList<>(recentHistory);
        Collections.reverse(historyForAI);

        // 5. Gọi AI
        String aiResponse;
        if (ollamaService.isRunning()) {
            aiResponse = ollamaService.chatWithContextAndHistory(messageContent, historyForAI, context);
        } else {
            // Fallback sang Gemini nếu Ollama không chạy
            aiResponse = aiService.chatWithContextAndHistory(messageContent, historyForAI, context);
        }

        // Lưu câu hỏi của User vào DB (đã kiểm tra trùng lặp ở trên)
        AiChatMessage userMsg = new AiChatMessage(user, "user", messageContent);
        aiChatRepo.save(userMsg);

        // 6. Lưu câu trả lời của AI vào DB
        AiChatMessage assistantMsg = new AiChatMessage(user, "assistant", aiResponse);
        aiChatRepo.save(assistantMsg);

        return ResponseEntity.ok(Map.of("response", aiResponse));
    }
}
