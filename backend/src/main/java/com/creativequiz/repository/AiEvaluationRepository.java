package com.creativequiz.repository;

import com.creativequiz.models.AiEvaluation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface AiEvaluationRepository extends JpaRepository<AiEvaluation, Long> {
}
