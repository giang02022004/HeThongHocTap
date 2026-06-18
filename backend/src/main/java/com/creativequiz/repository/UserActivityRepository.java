package com.creativequiz.repository;

import com.creativequiz.models.UserActivity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface UserActivityRepository extends JpaRepository<UserActivity, Long> {
    List<UserActivity> findByUserId(Long userId);

    java.util.Optional<UserActivity> findTopByUserIdOrderByTimestampDesc(Long userId);

    java.util.Optional<UserActivity> findTopByUserIdAndActivityTypeOrderByTimestampDesc(Long userId, String activityType);
}
