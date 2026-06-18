package com.creativequiz.repository;

import com.creativequiz.models.Enrollment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface EnrollmentRepository extends JpaRepository<Enrollment, Long> {
    List<Enrollment> findByUserId(Long userId);
    List<Enrollment> findByCourseId(Long courseId);
    boolean existsByUserIdAndCourseId(Long userId, Long courseId);

    @org.springframework.data.jpa.repository.Modifying
    @Query("DELETE FROM Enrollment e WHERE e.course.id = :courseId")
    void deleteByCourseId(@Param("courseId") Long courseId);

    /** Lấy tất cả enrollment của users trong cùng công ty (cho Collaborative Filtering) */
    @Query("SELECT e FROM Enrollment e WHERE e.user.company.id = :companyId")
    List<Enrollment> findByCompanyId(@Param("companyId") Long companyId);

    /** Lấy tất cả enrollment của users không thuộc công ty nào (B2C) */
    @Query("SELECT e FROM Enrollment e WHERE e.user.company IS NULL")
    List<Enrollment> findB2CEnrollments();
}
