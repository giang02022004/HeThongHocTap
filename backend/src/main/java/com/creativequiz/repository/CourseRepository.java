package com.creativequiz.repository;

import com.creativequiz.models.Course;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CourseRepository extends JpaRepository<Course, Long> {

    @Query("SELECT c FROM Course c LEFT JOIN FETCH c.category WHERE (c.status != 'deleted' OR c.status IS NULL) AND (c.isPrivate = false OR c.isPrivate IS NULL)")
    List<Course> findAllActive();

    @Query("SELECT c FROM Course c WHERE (c.status != 'deleted' OR c.status IS NULL) AND (c.isPrivate = false OR c.isPrivate IS NULL OR (:companyId IS NOT NULL AND c.company.id = :companyId))")
    org.springframework.data.domain.Page<Course> findAllAvailable(@org.springframework.data.repository.query.Param("companyId") Long companyId, org.springframework.data.domain.Pageable pageable);

    @Query("SELECT c FROM Course c WHERE (c.status != 'deleted' OR c.status IS NULL) AND (c.isPrivate = false OR c.isPrivate IS NULL OR (:companyId IS NOT NULL AND c.company.id = :companyId)) AND (c.category.id = :categoryId)")
    org.springframework.data.domain.Page<Course> findAllAvailableByCategoryId(@org.springframework.data.repository.query.Param("companyId") Long companyId, @org.springframework.data.repository.query.Param("categoryId") Long categoryId, org.springframework.data.domain.Pageable pageable);

    @Query("SELECT c FROM Course c WHERE (c.status != 'deleted' OR c.status IS NULL) AND (c.isPrivate = false OR c.isPrivate IS NULL OR (:companyId IS NOT NULL AND c.company.id = :companyId)) AND (c.category.id IN :categoryIds)")
    org.springframework.data.domain.Page<Course> findAllAvailableByCategoryIdIn(@org.springframework.data.repository.query.Param("companyId") Long companyId, @org.springframework.data.repository.query.Param("categoryIds") List<Long> categoryIds, org.springframework.data.domain.Pageable pageable);

    @Query("SELECT c FROM Course c LEFT JOIN FETCH c.category WHERE (c.status != 'deleted' OR c.status IS NULL) AND (c.isPrivate = false OR c.isPrivate IS NULL)")
    List<Course> findAllActiveAdmin();

    /**
     * Khóa học hiển thị được cho user:
     * - Tất cả khóa public (isPrivate = false)
     * - Khóa private của chính công ty user (nếu companyId != null)
     */
    @Query("SELECT c FROM Course c LEFT JOIN FETCH c.category WHERE (c.status != 'deleted' OR c.status IS NULL) AND (c.isPrivate = false OR c.isPrivate IS NULL OR c.company.id = :companyId)")
    List<Course> findAvailableForCompany(@org.springframework.data.repository.query.Param("companyId") Long companyId);

    /**
     * Full-text search: tìm theo tên khóa, mô tả, hoặc nội dung bài học.
     * Trả về DISTINCT để tránh trùng khi JOIN lessons.
     */
    @Query("SELECT DISTINCT c FROM Course c LEFT JOIN c.lessons l " +
           "WHERE (c.status != 'deleted' OR c.status IS NULL) " +
           "AND (c.isPrivate = false OR c.isPrivate IS NULL OR c.company.id = :companyId) " +
           "AND (LOWER(c.title) LIKE LOWER(CONCAT('%',:q,'%')) " +
           "  OR LOWER(c.description) LIKE LOWER(CONCAT('%',:q,'%')) " +
           "  OR LOWER(l.title) LIKE LOWER(CONCAT('%',:q,'%')) " +
           "  OR LOWER(l.content) LIKE LOWER(CONCAT('%',:q,'%')))")
    List<Course> searchFullText(
        @org.springframework.data.repository.query.Param("q") String query,
        @org.springframework.data.repository.query.Param("companyId") Long companyId);

    List<Course> findByCompanyIdAndIsPrivateTrue(Long companyId);
}
