package com.creativequiz.controllers;

import com.creativequiz.repository.CourseRepository;
import com.creativequiz.repository.QuizResultRepository;
import com.creativequiz.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    @Autowired
    private CourseRepository courseRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private QuizResultRepository quizResultRepository;

    @GetMapping("/stats")
    public ResponseEntity<Map<String, Object>> getDashboardStats() {
        Map<String, Object> stats = new HashMap<>();
        Long companyId = com.creativequiz.security.SecurityUtils.getCurrentCompanyId();
        
        long totalCourses = courseRepository.count();
        long totalWorkers;
        long totalAttempts;
        long certificates;
        
        if (companyId != null) {
            totalWorkers = userRepository.countByCompanyId(companyId);
            totalAttempts = quizResultRepository.countByCompanyId(companyId);
            certificates = quizResultRepository.countByCompanyIdAndScoreGreaterThanEqual(companyId, 80);
        } else {
            totalWorkers = userRepository.countByRoleNot("ROLE_ADMIN");
            totalAttempts = quizResultRepository.count();
            certificates = quizResultRepository.countByScoreGreaterThanEqual(80);
        }
        
        double completionRate = 0;
        if (totalAttempts > 0) {
            completionRate = (double) certificates / totalAttempts * 100;
        }

        stats.put("totalCourses", totalCourses);
        stats.put("totalWorkers", totalWorkers);
        stats.put("totalCertificates", certificates);
        stats.put("completionRate", String.format("%.1f%%", completionRate));

        return ResponseEntity.ok(stats);
    }

    @GetMapping("/chart")
    public ResponseEntity<List<Map<String, Object>>> getChartData() {
        java.time.LocalDate today = java.time.LocalDate.now();
        java.time.LocalDateTime startOf7DaysAgo = today.minusDays(6).atStartOfDay();
        java.sql.Timestamp timestamp = java.sql.Timestamp.valueOf(startOf7DaysAgo);
        Long companyId = com.creativequiz.security.SecurityUtils.getCurrentCompanyId();

        List<com.creativequiz.models.User> recentUsers;
        List<com.creativequiz.models.QuizResult> recentResults;

        if (companyId != null) {
            recentUsers = userRepository.findByCreatedAtAfterAndCompanyId(timestamp, companyId);
            recentResults = quizResultRepository.findBySubmittedAtAfterAndCompanyId(timestamp, companyId);
        } else {
            recentUsers = userRepository.findByCreatedAtAfter(timestamp);
            recentResults = quizResultRepository.findBySubmittedAtAfter(timestamp);
        }

        Map<java.time.LocalDate, Integer> userCounts = new HashMap<>();
        Map<java.time.LocalDate, Integer> certCounts = new HashMap<>();

        for (int i = 0; i < 7; i++) {
            java.time.LocalDate date = today.minusDays(6 - i);
            userCounts.put(date, 0);
            certCounts.put(date, 0);
        }

        for (com.creativequiz.models.User u : recentUsers) {
            if (u.getCreatedAt() != null) {
                java.time.LocalDate date = u.getCreatedAt().toLocalDateTime().toLocalDate();
                if (userCounts.containsKey(date)) {
                    userCounts.put(date, userCounts.get(date) + 1);
                }
            }
        }

        for (com.creativequiz.models.QuizResult r : recentResults) {
            if (r.getSubmittedAt() != null && r.getScore() != null && r.getScore() >= 80) {
                java.time.LocalDate date = r.getSubmittedAt().toLocalDateTime().toLocalDate();
                if (certCounts.containsKey(date)) {
                    certCounts.put(date, certCounts.get(date) + 1);
                }
            }
        }

        List<Map<String, Object>> chartData = new ArrayList<>();
        java.time.format.DateTimeFormatter formatter = java.time.format.DateTimeFormatter.ofPattern("dd/MM");
        for (int i = 0; i < 7; i++) {
            java.time.LocalDate date = today.minusDays(6 - i);
            Map<String, Object> point = new HashMap<>();
            point.put("date", date.format(formatter));
            point.put("newUsers", userCounts.get(date));
            point.put("certificates", certCounts.get(date));
            chartData.add(point);
        }

        return ResponseEntity.ok(chartData);
    }
}
