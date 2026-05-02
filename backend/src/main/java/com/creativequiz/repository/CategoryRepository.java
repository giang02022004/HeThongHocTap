package com.creativequiz.repository;

import com.creativequiz.models.Category;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CategoryRepository extends JpaRepository<Category, Long> {
    List<Category> findByParentCategoryIsNull();
    
    @Query("SELECT c FROM Category c WHERE c.status != 'deleted' OR c.status IS NULL")
    List<Category> findAllActive();

    Optional<Category> findByNameIgnoreCase(String name);

    List<Category> findByCompanyIdAndIsPrivateTrue(Long companyId);
}
