package com.creativequiz.repository;

import com.creativequiz.models.VideoLesson;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface VideoLessonRepository extends JpaRepository<VideoLesson, Long> {
    List<VideoLesson> findByLessonId(Long lessonId);
}
