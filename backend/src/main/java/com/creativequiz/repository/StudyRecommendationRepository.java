package com.creativequiz.repository;

import com.creativequiz.models.StudyRecommendation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface StudyRecommendationRepository extends JpaRepository<StudyRecommendation, Long> {
}
