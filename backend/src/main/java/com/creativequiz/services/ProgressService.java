package com.creativequiz.services;

import com.creativequiz.models.*;
import com.creativequiz.repository.*;
import com.creativequiz.dto.EnrollmentProgressDTO;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.*;

@Service
public class ProgressService {

    @Autowired
    private LearningProgressRepository tienDoRepo;

    @Autowired
    private CourseRepository khoaHocRepo;

    @Autowired
    private LessonRepository baiHocRepo;

    @Autowired
    private EnrollmentRepository dangKyRepo;

    @Autowired
    private QuizResultRepository ketQuaRepo;

    @Autowired
    private QuizDraftRepository quizDraftRepo;

    @Autowired
    private QuizRepository quizRepo;

    @Autowired
    private UserActivityRepository activityRepo;

    public void logActivity(Long userId, String type, Long targetId, String details) {
        userRepository.findById(userId).ifPresent(user -> {
            UserActivity activity = new UserActivity(user, type, targetId, details);
            activityRepo.save(activity);
        });
    }

    public List<EnrollmentProgressDTO> getMyEnrollmentsProgress(Long userId) {
        List<Enrollment> dsDangKy = dangKyRepo.findByUserId(userId);
        List<LearningProgress> dsTienDo = tienDoRepo.findByUserId(userId);
        List<QuizResult> dsKetQua = ketQuaRepo.findByUserId(userId);

        List<EnrollmentProgressDTO> ketQua = new ArrayList<>();

        for (Enrollment en : dsDangKy) {
            Course khoaHoc = en.getCourse();
            if (khoaHoc == null) continue;

            List<Lesson> dsBaiHoc = khoaHoc.getLessons();
            long soBaiHoanThanh = 0;
            if (dsBaiHoc != null && !dsBaiHoc.isEmpty()) {
                Set<Long> setBaiHocId = new HashSet<>();
                for (Lesson b : dsBaiHoc) setBaiHocId.add(b.getId());
                
                soBaiHoanThanh = dsTienDo.stream()
                        .filter(td -> setBaiHocId.contains(td.getLesson().getId()) && Boolean.TRUE.equals(td.getWatchedVideo()))
                        .count();
            }

            int phanTram = (dsBaiHoc == null || dsBaiHoc.isEmpty()) ? 100 
                          : (int) Math.round((double) soBaiHoanThanh / dsBaiHoc.size() * 100);

            Float diemCaoNhat = null; 
            if (khoaHoc.getQuizzes() != null && !khoaHoc.getQuizzes().isEmpty()) {
                Set<Long> setQuizId = new HashSet<>();
                for (Quiz q : khoaHoc.getQuizzes()) setQuizId.add(q.getId());

                diemCaoNhat = dsKetQua.stream()
                        .filter(kq -> setQuizId.contains(kq.getQuiz().getId()))
                        .map(QuizResult::getScore)
                        .filter(Objects::nonNull)
                        .max(Comparator.naturalOrder())
                        .orElse(null);
            }

            ketQua.add(new EnrollmentProgressDTO(
                    khoaHoc.getId(),
                    khoaHoc.getTitle(),
                    khoaHoc.getImageUrl(),
                    khoaHoc.getCategory() != null ? khoaHoc.getCategory().getName() : "Khác",
                    en.getEnrolledAt(),
                    phanTram,
                    diemCaoNhat,
                    dsBaiHoc != null ? dsBaiHoc.size() : 0,
                    (int)soBaiHoanThanh
            ));
        }
        return ketQua;
    }

    public String getPerformanceSummary(Long userId) {
        List<EnrollmentProgressDTO> progress = getMyEnrollmentsProgress(userId);
        StringBuilder summary = new StringBuilder("Ngữ cảnh học tập hiện tại: ");
        
        boolean hasData = false;
        for (EnrollmentProgressDTO p : progress) {
            if (p.getMaxScore() != null && p.getMaxScore() < 80) {
                summary.append("- Đã thi khóa '").append(p.getCourseTitle())
                       .append("' nhưng điểm còn thấp (").append(p.getMaxScore()).append("/100). ");
                hasData = true;
            } else if (p.getProgressPercent() < 100 && p.getProgressPercent() > 0) {
                summary.append("- Đang học dở khóa '").append(p.getCourseTitle())
                       .append("' (mới đạt ").append(p.getProgressPercent()).append("%). ");
                hasData = true;
            } else if (p.getMaxScore() != null && p.getMaxScore() >= 80) {
                summary.append("- Đã hoàn thành xuất sắc khóa '").append(p.getCourseTitle()).append("'. ");
                hasData = true;
            }
        }
        
        return hasData ? summary.toString() : "Học viên mới, chưa có dữ liệu lịch sử bài thi.";
    }

    public Map<String, Object> getCourseProgressDetail(Long userId, Long courseId) {
        Optional<Course> khoaHocOpt = khoaHocRepo.findById(courseId);
        if (khoaHocOpt.isEmpty()) return null;

        Course khoaHoc = khoaHocOpt.get();
        List<Long> dSachIdBaiHoc = khoaHoc.getLessons().stream().map(Lesson::getId).toList();
        List<LearningProgress> danhSachTienDo = tienDoRepo.findByUserIdAndLessonIdIn(userId, dSachIdBaiHoc);

        Map<Long, Map<String, Object>> ketQuaTiendo = new HashMap<>();
        for (LearningProgress td : danhSachTienDo) {
            Map<String, Object> trangThai = new HashMap<>();
            trangThai.put("daXemVideo", td.getWatchedVideo());
            trangThai.put("daLamQuiz", td.getDoneQuiz());
            ketQuaTiendo.put(td.getLesson().getId(), trangThai);
        }

        long soBaiHoanThanh = danhSachTienDo.stream().filter(td -> Boolean.TRUE.equals(td.getWatchedVideo())).count();
        int phanTramHoanThanh = dSachIdBaiHoc.isEmpty() ? 0 : (int) Math.round((double) soBaiHoanThanh / dSachIdBaiHoc.size() * 100);

        Map<String, Object> phanHoi = new HashMap<>();
        phanHoi.put("tongBai", dSachIdBaiHoc.size());
        phanHoi.put("baiHoanThanh", soBaiHoanThanh);
        phanHoi.put("phanTram", phanTramHoanThanh);
        phanHoi.put("tiendoBaiHoc", ketQuaTiendo);

        return phanHoi;
    }

    public void markLessonAsWatched(Long userId, Long lessonId) {
        Optional<Lesson> baiHocOpt = baiHocRepo.findById(lessonId);
        if (baiHocOpt.isEmpty()) return;

        LearningProgress tienDo = tienDoRepo.findByUserIdAndLessonId(userId, lessonId)
                .orElseGet(() -> {
                    LearningProgress bangMoi = new LearningProgress();
                    User nguoiDung = new User();
                    nguoiDung.setId(userId);
                    bangMoi.setUser(nguoiDung);
                    bangMoi.setLesson(baiHocOpt.get());
                    return bangMoi;
                });

        tienDo.setWatchedVideo(true);
        tienDoRepo.save(tienDo);
        
        // Log hành vi
        logActivity(userId, "WATCH_VIDEO", lessonId, "Xem bài học: " + baiHocOpt.get().getTitle());
    }

    @Autowired
    private UserRepository userRepository;

    @org.springframework.transaction.annotation.Transactional
    public QuizResult submitQuiz(Long userId, QuizResultSubmissionDTO request) {
        // Tìm Quiz trực tiếp bằng ID thay vì findAll() lãng phí hiệu năng
        Optional<Quiz> quizOpt = quizRepo.findById(request.getQuizId());
        
        QuizResult result = new QuizResult();
        
        User user = userRepository.findById(userId).orElse(null);
        if (user == null) return null;
        
        result.setUser(user);

        if (quizOpt.isPresent()) {
            Quiz q = quizOpt.get();
            result.setQuiz(q);
            result.setLevel(q.getLevel());
        } else {
            Quiz q = new Quiz();
            q.setId(request.getQuizId());
            result.setQuiz(q);
        }

        result.setScore(request.getScore());
        result.setTimeTaken(request.getTimeTaken());
        
        QuizResult savedResult = ketQuaRepo.save(result);

        // Cập nhật bảng LearningProgress nếu có lessonId
        if (request.getLessonId() != null) {
            Optional<Lesson> lessonOpt = baiHocRepo.findById(request.getLessonId());
            if (lessonOpt.isPresent()) {
                LearningProgress progress = tienDoRepo.findByUserIdAndLessonId(userId, request.getLessonId())
                        .orElseGet(() -> {
                            LearningProgress newProg = new LearningProgress();
                            newProg.setUser(user);
                            newProg.setLesson(lessonOpt.get());
                            return newProg;
                        });
                progress.setDoneQuiz(true);
                progress.setWatchedVideo(true);
                tienDoRepo.save(progress);
            }
        }
        
        // Xóa bản nháp sau khi đã nộp thành công
        xoaBanNhap(userId, request.getQuizId());

        // Tự động tính toán lại cấp độ người dùng (Dựa trên số lượng bài thi)
        recalculateUserLevel(userId);
        
        // Log hành vi
        logActivity(userId, "SUBMIT_QUIZ", request.getQuizId(), "Nộp bài Quiz. Điểm: " + request.getScore());

        return savedResult;
    }

    public void recalculateUserLevel(Long userId) {
        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isPresent()) {
            User user = userOpt.get();
            long quizCount = ketQuaRepo.countByUserId(userId);
            
            String newLevel = "Sơ cấp";
            if (quizCount >= 16) {
                newLevel = "Cao cấp";
            } else if (quizCount >= 6) {
                newLevel = "Trung cấp";
            }
            
            user.setLevel(newLevel);
            userRepository.save(user);
        }
    }

    @org.springframework.transaction.annotation.Transactional
    public void resetCourseForRetake(Long userId, Long courseId) {
        Optional<Course> courseOpt = khoaHocRepo.findById(courseId);
        if (courseOpt.isEmpty()) {
            return;
        }

        Course course = courseOpt.get();
        List<Long> quizIds = course.getQuizzes().stream()
                .map(Quiz::getId)
                .filter(Objects::nonNull)
                .toList();

        if (!quizIds.isEmpty()) {
            ketQuaRepo.deleteByUserIdAndQuizIdIn(userId, quizIds);
            for (Long quizId : quizIds) {
                quizDraftRepo.deleteByUserIdAndQuizId(userId, quizId);
            }
        }

        logActivity(userId, "RETAKE_QUIZ", courseId, "Bat dau thi lai khoa hoc");
    }

    // --- LOGIC LƯU NHÁP ---
    @org.springframework.transaction.annotation.Transactional
    public void luuBanNhap(Long userId, Long quizId, String duLieu) {
        if (userId == null || quizId == null) {
            System.err.println("CRITICAL: userId hoac quizId bi NULL khi luu ban nhap!");
            return;
        }
        System.out.println("DEBUG: Dang luu ban nhap cho User ID: " + userId + " - Quiz ID: " + quizId);
        if (duLieu == null || duLieu.trim().isEmpty()) {
            System.out.println("DEBUG: Du lieu nhap bi trong, bo qua luu!");
            return;
        }
        QuizDraft draft = quizDraftRepo.findByUserIdAndQuizId(userId, quizId)
                .orElse(new QuizDraft());
        if (draft.getId() == null) {
            User user = new User();
            user.setId(userId);
            draft.setUser(user);

            Quiz quiz = new Quiz();
            quiz.setId(quizId);
            draft.setQuiz(quiz);
        }
        draft.setDuLieuNhap(duLieu);
        quizDraftRepo.save(draft);
        System.out.println("DEBUG: Luu ban nhap THANH CONG vao database (quiz_nhap)");
    }

    public List<Map<String, Object>> getLeaderboard(Long companyId) {
        // Tổng hợp trực tiếp trong DB — không load toàn bộ QuizResult vào memory
        org.springframework.data.domain.Pageable top10 =
                org.springframework.data.domain.PageRequest.of(0, 10);

        List<Object[]> rows = (companyId != null)
                ? ketQuaRepo.findLeaderboardByCompany(companyId, top10)
                : ketQuaRepo.findLeaderboardB2C(top10);

        List<Map<String, Object>> leaderboard = new ArrayList<>();
        for (Object[] row : rows) {
            // row = [userId, username, totalScore]
            Long uid      = row[0] != null ? ((Number) row[0]).longValue() : null;
            String uname  = row[1] != null ? row[1].toString() : "Ẩn danh";
            double total  = row[2] != null ? ((Number) row[2]).doubleValue() : 0;

            String badge = "Học Viên Tiềm Năng";
            if (total >= 300) badge = "Khách VIP (Vàng)";
            else if (total >= 200) badge = "Học Viên Xuất Sắc (Bạc)";
            else if (total >= 100) badge = "Chăm Chỉ (Đồng)";

            Map<String, Object> map = new HashMap<>();
            map.put("userId", uid);
            map.put("username", uname);
            map.put("score", total);
            map.put("badge", badge);
            leaderboard.add(map);
        }
        return leaderboard;
    }

    @org.springframework.transaction.annotation.Transactional(readOnly = true)
    public String layBanNhap(Long userId, Long quizId) {
        System.out.println("DEBUG: [DETAIL] Bắt đầu truy vấn bản nháp cho User: " + userId + ", Quiz: " + quizId);
        String duLieu = quizDraftRepo.findByUserIdAndQuizId(userId, quizId)
                .map(QuizDraft::getDuLieuNhap)
                .orElse(null);
        System.out.println("DEBUG: [DETAIL] Kết quả truy vấn: " + (duLieu != null ? "Tìm thấy (" + duLieu.length() + " ký tự)" : "Không tìm thấy bản nháp"));
        return duLieu;
    }

    @org.springframework.transaction.annotation.Transactional
    public void xoaBanNhap(Long userId, Long quizId) {
        quizDraftRepo.deleteByUserIdAndQuizId(userId, quizId);
    }

    // DTO cho việc nộp bài
    public static class QuizResultSubmissionDTO {
        private Long quizId;
        private Long lessonId;
        private Float score;
        private Integer timeTaken;

        public Long getQuizId() { return quizId; }
        public void setQuizId(Long quizId) { this.quizId = quizId; }
        public Long getLessonId() { return lessonId; }
        public void setLessonId(Long lessonId) { this.lessonId = lessonId; }
        public Float getScore() { return score; }
        public void setScore(Float score) { this.score = score; }
        public Integer getTimeTaken() { return timeTaken; }
        public void setTimeTaken(Integer timeTaken) { this.timeTaken = timeTaken; }
    }
}
