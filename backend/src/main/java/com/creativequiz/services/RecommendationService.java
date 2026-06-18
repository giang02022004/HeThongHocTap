package com.creativequiz.services;

import com.creativequiz.dto.UserSignalDTO;
import com.creativequiz.dto.UserSignalDTO.CourseSignalDTO;
import com.creativequiz.dto.UserSignalDTO.CompanyEnrollmentDTO;
import com.creativequiz.models.*;
import com.creativequiz.repository.*;
import com.creativequiz.security.SecurityUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.*;
import java.util.stream.Collectors;

/**
 * RecommendationService — Hybrid Recommendation Engine (Java side)
 *
 * Trách nhiệm:
 * 1. Thu thập UserSignal (skill gap, lịch sử học, profile user)
 * 2. Chuẩn bị dữ liệu Collaborative (toàn bộ enrollment trong company)
 * 3. Gọi Python AI Service /ai/smart-recommend
 * 4. Trả về kết quả đã parse cho Controller
 */
@Service
public class RecommendationService {

    private static final Logger log = LoggerFactory.getLogger(RecommendationService.class);

    @Value("${ai.service.url:http://localhost:8000}")
    private String aiServiceUrl;

    @Autowired private UserRepository userRepository;
    @Autowired private EnrollmentRepository enrollmentRepository;
    @Autowired private QuizResultRepository quizResultRepository;
    @Autowired private CourseService courseService;

    private final RestTemplate restTemplate;

    public RecommendationService() {
        var factory = new org.springframework.http.client.SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(5_000);
        factory.setReadTimeout(60_000);
        this.restTemplate = new RestTemplate(factory);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // PUBLIC API
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Gợi ý khóa học thông minh bằng Hybrid Engine.
     * @return Map chứa "recommendations" (List) và "skill_gaps" (List)
     */
    @SuppressWarnings("unchecked")
    public Map<String, Object> getSmartRecommendations(Long userId) {
        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isEmpty()) {
            return fallback("Không tìm thấy người dùng.");
        }
        User user = userOpt.get();
        Long companyId = SecurityUtils.getCurrentCompanyId();

        try {
            UserSignalDTO signal = buildUserSignal(user, companyId);

            if (signal.getAvailableCourses().isEmpty()) {
                return fallback("Không có khóa học mới để gợi ý.");
            }

            log.info("[Recommend] User {} | {} courses | {} company enrollments | {} skill categories",
                    user.getUsername(),
                    signal.getAvailableCourses().size(),
                    signal.getCompanyEnrollments().size(),
                    signal.getSkillScores().size());

            return callPythonEngine(signal);

        } catch (Exception e) {
            log.error("[Recommend] Error for user {}: {}", userId, e.getMessage(), e);
            return fallback("Lỗi hệ thống: " + e.getMessage());
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // PRIVATE: BUILD USER SIGNAL
    // ─────────────────────────────────────────────────────────────────────────

    private UserSignalDTO buildUserSignal(User user, Long companyId) {
        UserSignalDTO signal = new UserSignalDTO();

        // 1. Profile
        signal.setId(user.getId());
        signal.setUsername(user.getUsername());
        signal.setLevel(nvl(user.getLevel(), "Cơ bản"));
        signal.setInterests(nvl(user.getInterests(), ""));
        signal.setSkills(nvl(user.getSkills(), ""));
        signal.setJob(nvl(user.getJob(), "Người lao động"));
        signal.setGoals(nvl(user.getGoals(), ""));
        signal.setAgeGroup(nvl(user.getAgeGroup(), ""));

        // 2. Khóa học đã đăng ký
        Set<Long> enrolledIds = enrollmentRepository.findByUserId(user.getId()).stream()
                .map(e -> e.getCourse().getId())
                .collect(Collectors.toSet());
        signal.setUserEnrolledIds(new ArrayList<>(enrolledIds));

        // 3. Khóa học khả dụng (gồm cả đã đăng ký để Python dùng huấn luyện MLP)
        List<Course> availableCourses = courseService.getAvailableCoursesForUser(companyId).stream()
                .filter(c -> c.getStatus() == null || !c.getStatus().equals("deleted"))
                .collect(Collectors.toList());

        signal.setAvailableCourses(
                availableCourses.stream()
                        .map(c -> new CourseSignalDTO(
                                c.getId(),
                                c.getTitle(),
                                nvl(c.getDescription(), ""),
                                nvl(c.getLevel(), ""),
                                c.getCategory() != null ? c.getCategory().getName() : "",
                                nvl(c.getImageUrl(), "")))
                        .collect(Collectors.toList()));

        // 4. Skill Gap — điểm trung bình theo category
        Map<String, Double> skillScores = buildSkillScoreMap(user.getId(), availableCourses);
        signal.setSkillScores(skillScores);

        // 5. Collaborative — toàn bộ enrollment trong company
        signal.setCompanyEnrollments(buildCompanyEnrollments(companyId));

        return signal;
    }

    /**
     * Tính điểm trung bình theo Category từ QuizResult.
     * Category của các khóa khả dụng nhưng user CHƯA học → giá trị null (skill gap 100%).
     */
    private Map<String, Double> buildSkillScoreMap(Long userId, List<Course> availableCourses) {
        // Lấy điểm TB từ DB
        Map<String, Double> dbScores = new HashMap<>();
        List<Object[]> rows = quizResultRepository.findAvgScoreByCategoryForUser(userId);
        for (Object[] row : rows) {
            String catName = (String) row[0];
            Double avg = row[1] != null ? ((Number) row[1]).doubleValue() : null;
            if (catName != null) dbScores.put(catName, avg);
        }

        // Thêm các category có khóa học nhưng user chưa thi (null = chưa học)
        for (Course c : availableCourses) {
            if (c.getCategory() != null) {
                dbScores.putIfAbsent(c.getCategory().getName(), null);
            }
        }

        return dbScores;
    }

    /**
     * Lấy toàn bộ enrollment trong company để phục vụ Collaborative Filtering.
     * Nhóm theo userId: {userId → List<courseId>}
     */
    private List<CompanyEnrollmentDTO> buildCompanyEnrollments(Long companyId) {
        List<Enrollment> allEnrollments = (companyId != null)
                ? enrollmentRepository.findByCompanyId(companyId)
                : enrollmentRepository.findB2CEnrollments();

        Map<Long, List<Long>> grouped = new LinkedHashMap<>();
        for (Enrollment e : allEnrollments) {
            if (e.getUser() != null && e.getCourse() != null) {
                grouped.computeIfAbsent(e.getUser().getId(), k -> new ArrayList<>())
                       .add(e.getCourse().getId());
            }
        }

        return grouped.entrySet().stream()
                .map(entry -> new CompanyEnrollmentDTO(entry.getKey(), entry.getValue()))
                .collect(Collectors.toList());
    }

    // ─────────────────────────────────────────────────────────────────────────
    // PRIVATE: GỌI PYTHON ENGINE
    // ─────────────────────────────────────────────────────────────────────────

    @SuppressWarnings("unchecked")
    private Map<String, Object> callPythonEngine(UserSignalDTO signal) {
        // Build request body khớp với Pydantic model bên Python
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("user_profile", buildUserProfileMap(signal));
        body.put("skill_scores", signal.getSkillScores());
        body.put("available_courses", signal.getAvailableCourses());
        body.put("company_enrollments", signal.getCompanyEnrollments());
        body.put("user_enrolled_ids", signal.getUserEnrolledIds());
        body.put("top_n", signal.getTopN());

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        HttpEntity<Map<String, Object>> request = new HttpEntity<>(body, headers);

        try {
            String url = aiServiceUrl + "/ai/smart-recommend";
            ResponseEntity<Map> response = restTemplate.postForEntity(url, request, Map.class);
            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                log.info("[Recommend] Python engine OK.");
                return (Map<String, Object>) response.getBody();
            }
        } catch (Exception e) {
            log.error("[Recommend] Python engine call failed: {}", e.getMessage());
        }

        return fallback("AI Service không phản hồi. Vui lòng thử lại sau.");
    }

    private Map<String, Object> buildUserProfileMap(UserSignalDTO s) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id",        s.getId());
        m.put("username",  s.getUsername());
        m.put("level",     s.getLevel());
        m.put("interests", s.getInterests());
        m.put("skills",    s.getSkills());
        m.put("job",       s.getJob());
        m.put("goals",     s.getGoals());
        m.put("ageGroup",  s.getAgeGroup());
        return m;
    }

    private Map<String, Object> fallback(String reason) {
        Map<String, Object> r = new HashMap<>();
        r.put("recommendations", Collections.emptyList());
        r.put("skill_gaps", Collections.emptyList());
        r.put("reason", reason);
        return r;
    }

    private String nvl(String s, String def) {
        return (s != null && !s.isBlank()) ? s : def;
    }
}
