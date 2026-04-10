package com.creativequiz.repository;

import com.creativequiz.models.ReadingContent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ReadingContentRepository extends JpaRepository<ReadingContent, Long> {
    List<ReadingContent> findByLessonId(Long lessonId);
}
