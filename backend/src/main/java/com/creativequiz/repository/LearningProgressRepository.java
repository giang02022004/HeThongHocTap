package com.creativequiz.repository;

import com.creativequiz.models.LearningProgress;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface LearningProgressRepository extends JpaRepository<LearningProgress, Long> {
    Optional<LearningProgress> findByUserIdAndLessonId(Long userId, Long lessonId);
    java.util.List<LearningProgress> findByUserId(Long userId);
    java.util.List<LearningProgress> findByUserIdAndLessonIdIn(Long userId, java.util.List<Long> lessonIds);
}
