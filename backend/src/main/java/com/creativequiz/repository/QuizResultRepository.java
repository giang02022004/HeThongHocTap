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
}
