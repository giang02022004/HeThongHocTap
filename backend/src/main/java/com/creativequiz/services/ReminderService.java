package com.creativequiz.services;

import com.creativequiz.models.Course;
import com.creativequiz.models.Enrollment;
import com.creativequiz.models.LearningProgress;
import com.creativequiz.models.User;
import com.creativequiz.models.UserActivity;
import com.creativequiz.repository.EnrollmentRepository;
import com.creativequiz.repository.LearningProgressRepository;
import com.creativequiz.repository.UserActivityRepository;
import com.creativequiz.repository.UserRepository;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ReminderService {

    private static final Logger logger = LoggerFactory.getLogger(ReminderService.class);

    private static final String REMINDER_EMAIL_ACTIVITY = "REMINDER_EMAIL";

    @Value("${reminder.inactivity-days:3}")
    private int inactivityDays;

    @Value("${reminder.inactivity-minutes:0}")
    private int inactivityMinutes;

    @Value("${reminder.low-progress-days:7}")
    private int lowProgressDays;

    @Value("${reminder.low-progress-threshold:50}")
    private int lowProgressThreshold;

    @Value("${reminder.email.enabled:false}")
    private boolean emailEnabled;

    @Value("${spring.mail.username:}")
    private String mailUsername;

    @Value("${app.mail.from-name:CreativeQuiz}")
    private String fromName;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private UserActivityRepository userActivityRepository;

    @Autowired
    private AIServiceClient aiServiceClient;

    @Autowired
    private EnrollmentRepository enrollmentRepository;

    @Autowired
    private LearningProgressRepository learningProgressRepository;

    @Autowired(required = false)
    private JavaMailSender mailSender;

    @Transactional(readOnly = true)
    public Map<String, Object> getReminderForUser(Long userId) {
        Map<String, Object> payload = new HashMap<>();
        List<String> reasons = new ArrayList<>();
        List<Map<String, Object>> lowProgressCourses = new ArrayList<>();

        Optional<UserActivity> lastActivity = userActivityRepository.findTopByUserIdOrderByTimestampDesc(userId);
        boolean useMinutes = inactivityMinutes > 0;
        long inactivityValue = lastActivity.isPresent()
            ? (useMinutes
                ? ChronoUnit.MINUTES.between(lastActivity.get().getTimestamp().toInstant(), Instant.now())
                : ChronoUnit.DAYS.between(lastActivity.get().getTimestamp().toInstant(), Instant.now()))
            : Long.MAX_VALUE;
        String inactivityUnit = useMinutes ? "phut" : "ngay";

        if (!lastActivity.isPresent()) {
            // Chỉ cảnh báo nếu tài khoản đã đăng ký quá thời gian quy định inactivityDays (hoặc inactivityMinutes)
            boolean shouldWarn = false;
            Optional<User> userOpt = userRepository.findById(userId);
            if (userOpt.isPresent() && userOpt.get().getCreatedAt() != null) {
                long elapsed = useMinutes
                    ? ChronoUnit.MINUTES.between(userOpt.get().getCreatedAt().toInstant(), Instant.now())
                    : ChronoUnit.DAYS.between(userOpt.get().getCreatedAt().toInstant(), Instant.now());
                long threshold = useMinutes ? inactivityMinutes : inactivityDays;
                if (elapsed >= threshold) {
                    shouldWarn = true;
                }
            }
            if (shouldWarn) {
                reasons.add("Ban chua co hoat dong hoc tap gan day.");
            }
        } else if (useMinutes && inactivityValue >= inactivityMinutes) {
            reasons.add("Ban da " + inactivityValue + " " + inactivityUnit + " chua hoc.");
        } else if (!useMinutes && inactivityValue >= inactivityDays) {
            reasons.add("Ban da " + inactivityValue + " " + inactivityUnit + " chua hoc.");
        }

        List<Enrollment> enrollments = enrollmentRepository.findByUserId(userId);
        for (Enrollment enrollment : enrollments) {
            if (enrollment.getCourse() == null || enrollment.getEnrolledAt() == null) {
                continue;
            }

            long daysSinceEnroll = ChronoUnit.DAYS.between(
                    enrollment.getEnrolledAt().toInstant(), Instant.now());
            if (daysSinceEnroll < lowProgressDays) {
                continue;
            }

            Course course = enrollment.getCourse();
            List<Long> lessonIds = course.getLessons().stream().map(l -> l.getId()).toList();
            int totalLessons = lessonIds.size();
            int completedLessons = 0;

            if (!lessonIds.isEmpty()) {
                List<LearningProgress> progress =
                        learningProgressRepository.findByUserIdAndLessonIdIn(userId, lessonIds);
                completedLessons = (int) progress.stream()
                        .filter(p -> Boolean.TRUE.equals(p.getWatchedVideo()))
                        .count();
            }

            int progressPercent = totalLessons == 0
                    ? 100
                    : (int) Math.round((double) completedLessons / totalLessons * 100);

            if (progressPercent < lowProgressThreshold) {
                Map<String, Object> item = new HashMap<>();
                item.put("courseId", course.getId());
                item.put("title", course.getTitle());
                item.put("progressPercent", progressPercent);
                item.put("enrolledAt", enrollment.getEnrolledAt());
                lowProgressCourses.add(item);
            }
        }

        if (!lowProgressCourses.isEmpty()) {
            reasons.add("Mot so khoa hoc dang cham tien do (< " + lowProgressThreshold + "%).");
        }

        boolean shouldRemind = !reasons.isEmpty();
        String aiMessage = "";
        
        if (shouldRemind) {
            try {
                String prompt = "Học viên này có nguy cơ bỏ học. Lý do: " + String.join(", ", reasons) + 
                                ". Hãy viết 1 câu nhắc nhở thật ngắn gọn (dưới 20 chữ), khéo léo và động viên họ quay lại học. TRẢ LỜI BẰNG TIẾNG VIỆT.";
                String context = "Bạn là AI SmartBuddy thân thiện. Bắt buộc CHỈ được dùng TIẾNG VIỆT để trả lời. Không dùng dấu ngoặc kép bọc ngoài câu.";
                Map<String, Object> aiResponseMap = aiServiceClient.chatWithOllama(prompt, context, null);
                if (aiResponseMap != null && aiResponseMap.containsKey("response")) {
                    aiMessage = (String) aiResponseMap.get("response");
                }
                
                // Fallback if AI fails or returns default error
                if (aiMessage == null || aiMessage.contains("Lỗi phản hồi") || aiMessage.isBlank()) {
                    aiMessage = "Bạn có nguy cơ bỏ học do ít tương tác. Hãy quay lại để giữ tiến độ nhé!";
                }
            } catch (Exception e) {
                logger.error("AI Warning Generation failed", e);
                aiMessage = "Bạn có nguy cơ bỏ học do ít tương tác. Hãy quay lại để giữ tiến độ nhé!";
            }
        }

        payload.put("shouldRemind", shouldRemind);
        payload.put("reasons", reasons);
        payload.put("inactivityValue", inactivityValue == Long.MAX_VALUE ? null : inactivityValue);
        payload.put("inactivityUnit", inactivityUnit);
        payload.put("lowProgressCourses", lowProgressCourses);
        payload.put("title", "⚠️ Cảnh báo Nguy Cơ Bỏ Học");
        payload.put("message", aiMessage);

        return payload;
    }

    @Scheduled(cron = "0 0 8 * * *")
    public void sendDailyEmailReminders() {
        if (!emailEnabled) {
            return;
        }
        if (mailSender == null || mailUsername == null || mailUsername.isBlank()) {
            logger.warn("Mail sender is not configured. Skipping reminder emails.");
            return;
        }

        List<User> users = userRepository.findAll();
        for (User user : users) {
            if (user.getEmail() == null || user.getEmail().isBlank()) {
                continue;
            }

            Map<String, Object> reminder = getReminderForUser(user.getId());
            if (!(Boolean) reminder.getOrDefault("shouldRemind", false)) {
                continue;
            }

            if (hasSentEmailToday(user.getId())) {
                continue;
            }

            try {
                String subject = "[CreativeQuiz] Nhac hoc hom nay";
                String body = buildEmailBody(user, reminder);
                sendEmail(user.getEmail(), subject, body);

                UserActivity log = new UserActivity(user, REMINDER_EMAIL_ACTIVITY, null,
                        "Sent reminder email");
                userActivityRepository.save(log);
            } catch (Exception e) {
                logger.error("Failed to send reminder email to {}: {}", user.getEmail(), e.getMessage());
            }
        }
    }

    private boolean hasSentEmailToday(Long userId) {
        Optional<UserActivity> lastEmail = userActivityRepository
                .findTopByUserIdAndActivityTypeOrderByTimestampDesc(userId, REMINDER_EMAIL_ACTIVITY);
        if (lastEmail.isEmpty()) {
            return false;
        }
        LocalDate lastDate = lastEmail.get().getTimestamp().toInstant()
                .atZone(ZoneId.systemDefault())
                .toLocalDate();
        return LocalDate.now().isEqual(lastDate);
    }

    private void sendEmail(String to, String subject, String body) throws Exception {
        var message = mailSender.createMimeMessage();
        var helper = new MimeMessageHelper(message, "UTF-8");
        helper.setTo(to);
        helper.setFrom(mailUsername, fromName);
        helper.setSubject(subject);
        helper.setText(body, false);
        mailSender.send(message);
    }

    private String buildEmailBody(User user, Map<String, Object> reminder) {
        StringBuilder sb = new StringBuilder();
        sb.append("Chao ").append(user.getUsername()).append(",\n\n");
        sb.append("SmartBuddy nhac nho ban quay lai hoc tap de giu tien do.\n");

        @SuppressWarnings("unchecked")
        List<String> reasons = (List<String>) reminder.getOrDefault("reasons", List.of());
        if (!reasons.isEmpty()) {
            sb.append("Ly do:\n");
            for (String r : reasons) {
                sb.append("- ").append(r).append("\n");
            }
        }

        @SuppressWarnings("unchecked")
        List<Map<String, Object>> lowProgress =
                (List<Map<String, Object>>) reminder.getOrDefault("lowProgressCourses", List.of());
        if (!lowProgress.isEmpty()) {
            sb.append("\nKhoa hoc tien do thap:\n");
            for (Map<String, Object> c : lowProgress) {
                sb.append("- ")
                  .append(c.getOrDefault("title", "Khoa hoc"))
                  .append(" (")
                  .append(c.getOrDefault("progressPercent", 0))
                  .append("%)\n");
            }
        }

        sb.append("\nHay dang nhap va tiep tuc hoc tap nhe!\n");
        sb.append("\n--\nCreativeQuiz");
        return sb.toString();
    }

    public void sendTestEmail(String to) throws Exception {
        if (mailSender == null || mailUsername == null || mailUsername.isBlank()) {
            throw new Exception("Mail sender is not configured (mailUsername is blank or mailSender is null).");
        }
        sendEmail(to, "[CreativeQuiz] Test SMTP Connection", "Xin chao, day la email thu nghiem tu CreativeQuiz!");
    }

    public void sendReminderEmailToUser(Long userId) throws Exception {
        if (mailSender == null || mailUsername == null || mailUsername.isBlank()) {
            throw new Exception("Mail sender is not configured.");
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new Exception("User not found"));
        if (user.getEmail() == null || user.getEmail().isBlank()) {
            throw new Exception("User email is blank");
        }

        Map<String, Object> reminder = getReminderForUser(user.getId());
        String subject = "[CreativeQuiz] Nhac hoc tu giang vien";
        String body = buildEmailBody(user, reminder);
        sendEmail(user.getEmail(), subject, body);

        UserActivity log = new UserActivity(user, REMINDER_EMAIL_ACTIVITY, null,
                "Sent manual reminder email by admin");
        userActivityRepository.save(log);
    }
}
