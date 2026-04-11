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

import java.util.HashMap;
import java.util.Map;

@CrossOrigin(origins = "*", maxAge = 3600)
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
        
        long totalCourses = courseRepository.count();
        long totalWorkers = userRepository.countByRoleNot("ROLE_ADMIN");
        long totalAttempts = quizResultRepository.count();
        long certificates = quizResultRepository.countByScoreGreaterThanEqual(80);
        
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
}
