package com.creativequiz.repository;

import com.creativequiz.models.Course;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CourseRepository extends JpaRepository<Course, Long> {
    
    @Query("SELECT c FROM Course c LEFT JOIN FETCH c.category WHERE c.status != 'deleted' OR c.status IS NULL")
    List<Course> findAllActive();
}
