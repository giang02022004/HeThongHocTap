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

import com.creativequiz.repository.EnrollmentRepository;
import com.creativequiz.repository.LearningProgressRepository;
import com.creativequiz.repository.CategoryRepository;
import com.creativequiz.repository.CompanyRepository;
import com.creativequiz.repository.UserActivityRepository;
import org.springframework.security.access.prepost.PreAuthorize;
import java.util.stream.Collectors;
import java.util.Objects;
import java.util.Comparator;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    @Autowired
    private CourseRepository courseRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private QuizResultRepository quizResultRepository;

    @Autowired
    private LearningProgressRepository learningProgressRepository;

    @Autowired
    private EnrollmentRepository enrollmentRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private CompanyRepository companyRepository;

    @Autowired
    private UserActivityRepository userActivityRepository;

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

        List<com.creativequiz.models.User> users = companyId != null 
            ? userRepository.findByCompanyId(companyId) 
            : userRepository.findAll();
        List<Long> userIds = users.stream().map(com.creativequiz.models.User::getId).collect(Collectors.toList());
        
        long totalWatchTimeSeconds = 0;
        if (!userIds.isEmpty()) {
            totalWatchTimeSeconds = learningProgressRepository.findAll().stream()
                .filter(lp -> lp.getUser() != null && userIds.contains(lp.getUser().getId()))
                .mapToInt(lp -> lp.getWatchTime() != null ? lp.getWatchTime() : 0)
                .sum();
        }
        
        long totalQuizTimeSeconds = 0;
        List<com.creativequiz.models.QuizResult> quizResults = companyId != null 
            ? quizResultRepository.findByCompanyId(companyId) 
            : quizResultRepository.findAll();
            
        totalQuizTimeSeconds = quizResults.stream()
            .mapToInt(qr -> qr.getTimeTaken() != null ? qr.getTimeTaken() : 0)
            .sum();
            
        double totalStudyHours = (double) (totalWatchTimeSeconds + totalQuizTimeSeconds) / 3600.0;

        stats.put("totalCourses", totalCourses);
        stats.put("totalWorkers", totalWorkers);
        stats.put("totalCertificates", certificates);
        stats.put("completionRate", String.format("%.1f%%", completionRate));
        stats.put("totalStudyHours", String.format("%.1f", totalStudyHours));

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

    @GetMapping("/advanced-stats")
    @PreAuthorize("hasRole('ADMIN') or hasRole('COMPANY_ADMIN')")
    public ResponseEntity<Map<String, Object>> getAdvancedStats() {
        Long companyId = com.creativequiz.security.SecurityUtils.getCurrentCompanyId();
        
        List<com.creativequiz.models.User> users = companyId != null 
            ? userRepository.findByCompanyId(companyId) 
            : userRepository.findAll();
            
        List<Long> userIds = users.stream().map(com.creativequiz.models.User::getId).collect(Collectors.toList());
        
        // Hourly activity distribution
        int[] hourlyCounts = new int[24];
        List<com.creativequiz.models.UserActivity> activities = userActivityRepository.findAll();
        for (com.creativequiz.models.UserActivity act : activities) {
            if (act.getUser() != null && (companyId == null || Objects.equals(act.getUser().getCompany() != null ? act.getUser().getCompany().getId() : null, companyId))) {
                if (act.getTimestamp() != null) {
                    int hour = act.getTimestamp().toLocalDateTime().getHour();
                    hourlyCounts[hour]++;
                }
            }
        }
        
        List<Map<String, Object>> hourlyChart = new ArrayList<>();
        for (int i = 0; i < 24; i++) {
            Map<String, Object> point = new HashMap<>();
            point.put("hour", String.format("%02d:00", i));
            point.put("count", hourlyCounts[i]);
            hourlyChart.add(point);
        }
        
        Map<String, Object> response = new HashMap<>();
        response.put("hourlyActivity", hourlyChart);
        
        return ResponseEntity.ok(response);
    }

    @GetMapping("/courses-stats")
    @PreAuthorize("hasRole('ADMIN') or hasRole('COMPANY_ADMIN')")
    public ResponseEntity<List<Map<String, Object>>> getCoursesStats() {
        Long companyId = com.creativequiz.security.SecurityUtils.getCurrentCompanyId();
        
        List<com.creativequiz.models.Course> courses = courseRepository.findAll();
        List<com.creativequiz.models.Enrollment> enrollments = companyId != null
            ? enrollmentRepository.findByCompanyId(companyId)
            : enrollmentRepository.findAll();
            
        List<com.creativequiz.models.QuizResult> quizResults = companyId != null
            ? quizResultRepository.findByCompanyId(companyId)
            : quizResultRepository.findAll();
            
        List<Map<String, Object>> result = new ArrayList<>();
        
        for (com.creativequiz.models.Course course : courses) {
            if (course.getStatus() != null && course.getStatus().equals("deleted")) continue;
            
            List<com.creativequiz.models.Enrollment> courseEnrollments = enrollments.stream()
                .filter(e -> e.getCourse() != null && Objects.equals(e.getCourse().getId(), course.getId()))
                .collect(Collectors.toList());
                
            int enrolledCount = courseEnrollments.size();
            int completedCount = 0;
            double sumProgress = 0;
            
            for (com.creativequiz.models.Enrollment en : courseEnrollments) {
                if (en.getUser() == null) continue;
                int totalLessons = course.getLessons().size();
                int completedLessons = 0;
                if (totalLessons > 0) {
                    List<Long> lessonIds = course.getLessons().stream()
                        .map(l -> l.getId()).collect(Collectors.toList());
                    completedLessons = (int) learningProgressRepository.findByUserIdAndLessonIdIn(en.getUser().getId(), lessonIds).stream()
                        .filter(p -> Boolean.TRUE.equals(p.getWatchedVideo()))
                        .count();
                }
                int progressPercent = totalLessons == 0 ? 100
                    : (int) Math.round((double) completedLessons / totalLessons * 100);
                    
                sumProgress += progressPercent;
                if (progressPercent >= 100) {
                    completedCount++;
                }
            }
            
            double averageProgress = enrolledCount == 0 ? 0 : sumProgress / enrolledCount;
            
            List<Long> quizIds = course.getQuizzes().stream()
                .map(q -> q.getId()).collect(Collectors.toList());
                
            double averageScore = 0;
            List<Float> scores = quizResults.stream()
                .filter(qr -> qr.getQuiz() != null && quizIds.contains(qr.getQuiz().getId()) && qr.getScore() != null)
                .map(com.creativequiz.models.QuizResult::getScore)
                .collect(Collectors.toList());
                
            if (!scores.isEmpty()) {
                averageScore = scores.stream().mapToDouble(Float::doubleValue).average().orElse(0);
            }
            
            Map<String, Object> courseRow = new HashMap<>();
            courseRow.put("courseId", course.getId());
            courseRow.put("title", course.getTitle());
            courseRow.put("category", course.getCategory() != null ? course.getCategory().getName() : "Khác");
            courseRow.put("enrolledCount", enrolledCount);
            courseRow.put("completedCount", completedCount);
            courseRow.put("averageProgress", String.format("%.1f%%", averageProgress));
            courseRow.put("averageScore", scores.isEmpty() ? "-" : String.format("%.1f", averageScore));
            
            result.add(courseRow);
        }
        
        return ResponseEntity.ok(result);
    }

    @GetMapping("/quiz-stats")
    @PreAuthorize("hasRole('ADMIN') or hasRole('COMPANY_ADMIN')")
    public ResponseEntity<List<Map<String, Object>>> getQuizStats() {
        Long companyId = com.creativequiz.security.SecurityUtils.getCurrentCompanyId();
        
        List<com.creativequiz.models.Course> courses = courseRepository.findAll();
        List<com.creativequiz.models.QuizResult> quizResults = companyId != null
            ? quizResultRepository.findByCompanyId(companyId)
            : quizResultRepository.findAll();
            
        List<Map<String, Object>> result = new ArrayList<>();
        
        for (com.creativequiz.models.Course course : courses) {
            if (course.getStatus() != null && course.getStatus().equals("deleted")) continue;
            for (com.creativequiz.models.Quiz quiz : course.getQuizzes()) {
                List<com.creativequiz.models.QuizResult> results = quizResults.stream()
                    .filter(qr -> qr.getQuiz() != null && Objects.equals(qr.getQuiz().getId(), quiz.getId()))
                    .collect(Collectors.toList());
                    
                int totalAttempts = results.size();
                double averageScore = 0;
                long passCount = 0;
                long failCount = 0;
                int scoreLessThan60 = 0;
                int score60to79 = 0;
                int score80to100 = 0;
                
                if (totalAttempts > 0) {
                    averageScore = results.stream()
                        .mapToDouble(qr -> qr.getScore() != null ? qr.getScore() : 0)
                        .average().orElse(0);
                        
                    for (com.creativequiz.models.QuizResult qr : results) {
                        float score = qr.getScore() != null ? qr.getScore() : 0.0f;
                        if (score >= 80) {
                            passCount++;
                            score80to100++;
                        } else {
                            failCount++;
                            if (score < 60) {
                                scoreLessThan60++;
                            } else {
                                score60to79++;
                            }
                        }
                    }
                }
                
                double passRate = totalAttempts == 0 ? 0 : (double) passCount / totalAttempts * 100.0;
                
                Map<String, Object> quizRow = new HashMap<>();
                quizRow.put("quizId", quiz.getId());
                quizRow.put("title", "Bài thi: " + course.getTitle());
                quizRow.put("courseTitle", course.getTitle());
                quizRow.put("totalAttempts", totalAttempts);
                quizRow.put("averageScore", totalAttempts == 0 ? "-" : String.format("%.1f", averageScore));
                quizRow.put("passRate", String.format("%.1f%%", passRate));
                quizRow.put("passCount", passCount);
                quizRow.put("failCount", failCount);
                
                Map<String, Object> distribution = new HashMap<>();
                distribution.put("under60", scoreLessThan60);
                distribution.put("from60to79", score60to79);
                distribution.put("from80to100", score80to100);
                quizRow.put("scoreDistribution", distribution);
                
                result.add(quizRow);
            }
        }
        
        return ResponseEntity.ok(result);
    }

    @GetMapping("/category-stats")
    @PreAuthorize("hasRole('ADMIN') or hasRole('COMPANY_ADMIN')")
    public ResponseEntity<List<Map<String, Object>>> getCategoryStats() {
        Long companyId = com.creativequiz.security.SecurityUtils.getCurrentCompanyId();
        
        List<com.creativequiz.models.Category> categories = categoryRepository.findAll();
        List<com.creativequiz.models.Enrollment> enrollments = companyId != null
            ? enrollmentRepository.findByCompanyId(companyId)
            : enrollmentRepository.findAll();
            
        List<com.creativequiz.models.QuizResult> quizResults = companyId != null
            ? quizResultRepository.findByCompanyId(companyId)
            : quizResultRepository.findAll();
            
        List<Map<String, Object>> result = new ArrayList<>();
        
        for (com.creativequiz.models.Category cat : categories) {
            List<com.creativequiz.models.Enrollment> catEnrollments = enrollments.stream()
                .filter(e -> e.getCourse() != null && e.getCourse().getCategory() != null && Objects.equals(e.getCourse().getCategory().getId(), cat.getId()))
                .collect(Collectors.toList());
                
            int enrolledCount = catEnrollments.size();
            double sumProgress = 0;
            for (com.creativequiz.models.Enrollment en : catEnrollments) {
                if (en.getUser() == null || en.getCourse() == null) continue;
                int totalLessons = en.getCourse().getLessons().size();
                int completedLessons = 0;
                if (totalLessons > 0) {
                    List<Long> lessonIds = en.getCourse().getLessons().stream()
                        .map(l -> l.getId()).collect(Collectors.toList());
                    completedLessons = (int) learningProgressRepository.findByUserIdAndLessonIdIn(en.getUser().getId(), lessonIds).stream()
                        .filter(p -> Boolean.TRUE.equals(p.getWatchedVideo()))
                        .count();
                }
                int progressPercent = totalLessons == 0 ? 100
                    : (int) Math.round((double) completedLessons / totalLessons * 100);
                sumProgress += progressPercent;
            }
            
            double averageProgress = enrolledCount == 0 ? 0 : sumProgress / enrolledCount;
            
            double averageScore = 0;
            List<Float> scores = quizResults.stream()
                .filter(qr -> qr.getQuiz() != null && qr.getQuiz().getCourse() != null &&
                              qr.getQuiz().getCourse().getCategory() != null &&
                              Objects.equals(qr.getQuiz().getCourse().getCategory().getId(), cat.getId()) &&
                              qr.getScore() != null)
                .map(com.creativequiz.models.QuizResult::getScore)
                .collect(Collectors.toList());
                
            if (!scores.isEmpty()) {
                averageScore = scores.stream().mapToDouble(Float::doubleValue).average().orElse(0);
            }
            
            Map<String, Object> catRow = new HashMap<>();
            catRow.put("categoryId", cat.getId());
            catRow.put("name", cat.getName());
            catRow.put("enrolledCount", enrolledCount);
            catRow.put("averageProgress", String.format("%.1f%%", averageProgress));
            catRow.put("averageScore", scores.isEmpty() ? "-" : String.format("%.1f", averageScore));
            
            result.add(catRow);
        }
        
        return ResponseEntity.ok(result);
    }

    @GetMapping("/job-stats")
    @PreAuthorize("hasRole('ADMIN') or hasRole('COMPANY_ADMIN')")
    public ResponseEntity<List<Map<String, Object>>> getJobStats() {
        Long companyId = com.creativequiz.security.SecurityUtils.getCurrentCompanyId();
        
        List<com.creativequiz.models.User> users = companyId != null
            ? userRepository.findByCompanyId(companyId)
            : userRepository.findAll();
            
        List<com.creativequiz.models.Enrollment> enrollments = companyId != null
            ? enrollmentRepository.findByCompanyId(companyId)
            : enrollmentRepository.findAll();
            
        List<com.creativequiz.models.QuizResult> quizResults = companyId != null
            ? quizResultRepository.findByCompanyId(companyId)
            : quizResultRepository.findAll();
            
        Map<String, List<com.creativequiz.models.User>> usersByJob = users.stream()
            .collect(Collectors.groupingBy(u -> u.getJob() == null || u.getJob().trim().isEmpty() ? "Chưa thiết lập" : u.getJob().trim()));
            
        List<Map<String, Object>> result = new ArrayList<>();
        
        for (Map.Entry<String, List<com.creativequiz.models.User>> entry : usersByJob.entrySet()) {
            String jobName = entry.getKey();
            List<com.creativequiz.models.User> jobUsers = entry.getValue();
            List<Long> jobUserIds = jobUsers.stream().map(com.creativequiz.models.User::getId).collect(Collectors.toList());
            
            int userCount = jobUsers.size();
            
            List<com.creativequiz.models.Enrollment> jobEnrollments = enrollments.stream()
                .filter(e -> e.getUser() != null && jobUserIds.contains(e.getUser().getId()))
                .collect(Collectors.toList());
                
            double sumProgress = 0;
            int enrolledCount = jobEnrollments.size();
            for (com.creativequiz.models.Enrollment en : jobEnrollments) {
                if (en.getUser() == null || en.getCourse() == null) continue;
                int totalLessons = en.getCourse().getLessons().size();
                int completedLessons = 0;
                if (totalLessons > 0) {
                    List<Long> lessonIds = en.getCourse().getLessons().stream()
                        .map(l -> l.getId()).collect(Collectors.toList());
                    completedLessons = (int) learningProgressRepository.findByUserIdAndLessonIdIn(en.getUser().getId(), lessonIds).stream()
                        .filter(p -> Boolean.TRUE.equals(p.getWatchedVideo()))
                        .count();
                }
                int progressPercent = totalLessons == 0 ? 100
                    : (int) Math.round((double) completedLessons / totalLessons * 100);
                sumProgress += progressPercent;
            }
            double averageProgress = enrolledCount == 0 ? 0 : sumProgress / enrolledCount;
            
            List<com.creativequiz.models.QuizResult> jobQuizResults = quizResults.stream()
                .filter(qr -> qr.getUser() != null && jobUserIds.contains(qr.getUser().getId()))
                .collect(Collectors.toList());
                
            double averageScore = 0;
            long certificatesCount = 0;
            if (!jobQuizResults.isEmpty()) {
                averageScore = jobQuizResults.stream()
                    .filter(qr -> qr.getScore() != null)
                    .mapToDouble(com.creativequiz.models.QuizResult::getScore)
                    .average().orElse(0);
                    
                certificatesCount = jobQuizResults.stream()
                    .filter(qr -> qr.getScore() != null && qr.getScore() >= 80)
                    .count();
            }
            
            Map<String, Object> jobRow = new HashMap<>();
            jobRow.put("jobName", jobName);
            jobRow.put("userCount", userCount);
            jobRow.put("averageProgress", String.format("%.1f%%", averageProgress));
            jobRow.put("averageScore", jobQuizResults.isEmpty() ? "-" : String.format("%.1f", averageScore));
            jobRow.put("certificatesCount", certificatesCount);
            
            result.add(jobRow);
        }
        
        return ResponseEntity.ok(result);
    }

    @GetMapping("/company-stats")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<Map<String, Object>>> getCompanyStats() {
        List<com.creativequiz.models.Company> companies = companyRepository.findAll();
        List<com.creativequiz.models.User> allUsers = userRepository.findAll();
        List<com.creativequiz.models.Enrollment> allEnrollments = enrollmentRepository.findAll();
        List<com.creativequiz.models.QuizResult> allQuizResults = quizResultRepository.findAll();
        
        List<Map<String, Object>> result = new ArrayList<>();
        
        List<com.creativequiz.models.User> b2cUsers = allUsers.stream()
            .filter(u -> u.getCompany() == null && !"ROLE_ADMIN".equals(u.getRole()))
            .collect(Collectors.toList());
        List<Long> b2cUserIds = b2cUsers.stream().map(com.creativequiz.models.User::getId).collect(Collectors.toList());
        
        long b2cEnrollmentCount = allEnrollments.stream()
            .filter(e -> e.getUser() != null && b2cUserIds.contains(e.getUser().getId()))
            .count();
            
        long b2cCertificates = allQuizResults.stream()
            .filter(qr -> qr.getUser() != null && b2cUserIds.contains(qr.getUser().getId()) && qr.getScore() != null && qr.getScore() >= 80)
            .count();
            
        long b2cAttempts = allQuizResults.stream()
            .filter(qr -> qr.getUser() != null && b2cUserIds.contains(qr.getUser().getId()))
            .count();
            
        double b2cCompletionRate = b2cAttempts == 0 ? 0 : (double) b2cCertificates / b2cAttempts * 100.0;
        
        Map<String, Object> b2cRow = new HashMap<>();
        b2cRow.put("companyId", 0L);
        b2cRow.put("name", "Người dùng tự do (B2C)");
        b2cRow.put("totalUsers", b2cUsers.size());
        b2cRow.put("totalEnrollments", b2cEnrollmentCount);
        b2cRow.put("totalCertificates", b2cCertificates);
        b2cRow.put("completionRate", String.format("%.1f%%", b2cCompletionRate));
        result.add(b2cRow);
        
        for (com.creativequiz.models.Company comp : companies) {
            List<com.creativequiz.models.User> compUsers = allUsers.stream()
                .filter(u -> u.getCompany() != null && Objects.equals(u.getCompany().getId(), comp.getId()))
                .collect(Collectors.toList());
            List<Long> compUserIds = compUsers.stream().map(com.creativequiz.models.User::getId).collect(Collectors.toList());
            
            long enrollmentCount = allEnrollments.stream()
                .filter(e -> e.getUser() != null && compUserIds.contains(e.getUser().getId()))
                .count();
                
            long certificates = allQuizResults.stream()
                .filter(qr -> qr.getUser() != null && compUserIds.contains(compUserIds.contains(qr.getUser().getId())) && qr.getScore() != null && qr.getScore() >= 80)
                .count();
                
            long totalAttempts = allQuizResults.stream()
                .filter(qr -> qr.getUser() != null && compUserIds.contains(qr.getUser().getId()))
                .count();
                
            double completionRate = totalAttempts == 0 ? 0 : (double) certificates / totalAttempts * 100.0;
            
            Map<String, Object> compRow = new HashMap<>();
            compRow.put("companyId", comp.getId());
            compRow.put("name", comp.getName());
            compRow.put("totalUsers", compUsers.size());
            compRow.put("totalEnrollments", enrollmentCount);
            compRow.put("totalCertificates", certificates);
            compRow.put("completionRate", String.format("%.1f%%", completionRate));
            
            result.add(compRow);
        }
        
        return ResponseEntity.ok(result);
    }
}
