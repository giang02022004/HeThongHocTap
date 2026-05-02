package com.creativequiz.repository;

import com.creativequiz.models.QuizResult;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface QuizResultRepository extends JpaRepository<QuizResult, Long> {
    java.util.List<QuizResult> findByUserId(Long userId);
    long countByUserId(Long userId);
    long countByScoreGreaterThanEqual(int score);
    long count();
    java.util.List<QuizResult> findBySubmittedAtAfter(java.sql.Timestamp timestamp);

    @org.springframework.data.jpa.repository.Query("SELECT COUNT(q) FROM QuizResult q WHERE q.user.company.id = :companyId")
    long countByCompanyId(@org.springframework.data.repository.query.Param("companyId") Long companyId);

    @org.springframework.data.jpa.repository.Query("SELECT COUNT(q) FROM QuizResult q WHERE q.user.company.id = :companyId AND q.score >= :score")
    long countByCompanyIdAndScoreGreaterThanEqual(@org.springframework.data.repository.query.Param("companyId") Long companyId, @org.springframework.data.repository.query.Param("score") int score);

    @org.springframework.data.jpa.repository.Query("SELECT q FROM QuizResult q WHERE q.user.company.id = :companyId AND q.submittedAt > :timestamp")
    java.util.List<QuizResult> findBySubmittedAtAfterAndCompanyId(@org.springframework.data.repository.query.Param("timestamp") java.sql.Timestamp timestamp, @org.springframework.data.repository.query.Param("companyId") Long companyId);

    /** Xếp hạng nội bộ công ty — tổng hợp trực tiếp trong DB, không load toàn bộ vào memory */
    @org.springframework.data.jpa.repository.Query(
        "SELECT q.user.id, q.user.username, SUM(q.score) " +
        "FROM QuizResult q " +
        "WHERE q.user.company.id = :companyId AND q.score IS NOT NULL " +
        "GROUP BY q.user.id, q.user.username " +
        "ORDER BY SUM(q.score) DESC")
    java.util.List<Object[]> findLeaderboardByCompany(
        @org.springframework.data.repository.query.Param("companyId") Long companyId,
        org.springframework.data.domain.Pageable pageable);

    /** Xếp hạng B2C — chỉ user không thuộc công ty nào */
    @org.springframework.data.jpa.repository.Query(
        "SELECT q.user.id, q.user.username, SUM(q.score) " +
        "FROM QuizResult q " +
        "WHERE q.user.company IS NULL AND q.score IS NOT NULL " +
        "GROUP BY q.user.id, q.user.username " +
        "ORDER BY SUM(q.score) DESC")
    java.util.List<Object[]> findLeaderboardB2C(org.springframework.data.domain.Pageable pageable);
}
