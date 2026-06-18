package com.creativequiz.payload.request;

import lombok.Data;
import java.util.List;

@Data
public class CourseRequest {
    private String title;
    private String description;
    private String imageUrl;
    private Long categoryId;
    private String level;
    private Boolean requireFaceVerification;
    private List<LessonRequest> lessons;
    private List<QuizRequest> quizzes;


    @Data
    public static class LessonRequest {
        private String title;
        private String content;
        private String videoUrl;
        private String readingText;
        private String infographicUrl;
    }

    @Data
    public static class QuizRequest {
        private String title;
        private List<QuestionRequest> questions;
    }

    @Data
    public static class QuestionRequest {
        private String text;
        private String difficulty;
        private String type;
        private Integer lessonIndex;
        private List<AnswerRequest> options;
    }

    @Data
    public static class AnswerRequest {
        private String text;
        private Boolean isCorrect;
        private String explanation;
    }
}
