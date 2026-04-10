package com.creativequiz.repository;

import com.creativequiz.models.QuizDraft;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface QuizDraftRepository extends JpaRepository<QuizDraft, Long> {
    Optional<QuizDraft> findByUserIdAndQuizId(Long userId, Long quizId);
    void deleteByUserIdAndQuizId(Long userId, Long quizId);
}
