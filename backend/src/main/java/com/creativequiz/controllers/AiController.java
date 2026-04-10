package com.creativequiz.controllers;

import com.creativequiz.services.AiService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@CrossOrigin(origins = "*", maxAge = 3600)
@RestController
@RequestMapping("/api/ai")
public class AiController {

    @Autowired
    private AiService aiService;

    @PostMapping("/summarize")
    public ResponseEntity<?> summarize(@RequestBody Map<String, String> request) {
        String text = request.get("text");
        if (text == null || text.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Văn bản không được để trống"));
        }

        String summary = aiService.summarize(text);
        return ResponseEntity.ok(Map.of("summary", summary));
    }

    @PostMapping("/generate-questions")
    public ResponseEntity<?> generateQuestions(@RequestBody Map<String, String> request) {
        String text = request.get("text");
        if (text == null || text.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Văn bản bài học không được để trống"));
        }

        String questionsJson = aiService.generateQuestions(text);
        return ResponseEntity.ok(Map.of("questions", questionsJson));
    }
}
