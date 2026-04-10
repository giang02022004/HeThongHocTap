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
    }

    public QuizResult submitQuiz(Long userId, QuizResultSubmissionDTO request) {
        // Tìm Quiz thật để lấy cap_do (level)
        Optional<Quiz> quizOpt = khoaHocRepo.findAll().stream()
                .flatMap(c -> c.getQuizzes().stream())
                .filter(q -> q.getId().equals(request.getQuizId()))
                .findFirst();
        
        QuizResult result = new QuizResult();
        
        User user = new User();
        user.setId(userId);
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
        
        return savedResult;
    }

    // --- LOGIC LƯU NHÁP ---
    public void luuBanNhap(Long userId, Long quizId, String duLieu) {
        QuizDraft banNhap = quizDraftRepo.findByUserIdAndQuizId(userId, quizId)
                .orElseGet(() -> {
                    QuizDraft moi = new QuizDraft();
                    User u = new User(); u.setId(userId);
                    Quiz q = new Quiz(); q.setId(quizId);
                    moi.setUser(u);
                    moi.setQuiz(q);
                    return moi;
                });
        banNhap.setDuLieuNhap(duLieu);
        quizDraftRepo.save(banNhap);
    }

    public String layBanNhap(Long userId, Long quizId) {
        return quizDraftRepo.findByUserIdAndQuizId(userId, quizId)
                .map(QuizDraft::getDuLieuNhap)
                .orElse(null);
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
