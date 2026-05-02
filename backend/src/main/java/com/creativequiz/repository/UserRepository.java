package com.creativequiz.repository;

import com.creativequiz.models.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByUsername(String username);
    Boolean existsByUsername(String username);
    Boolean existsByEmail(String email);
    long countByRoleNot(String role);
    java.util.List<User> findByCreatedAtAfter(java.sql.Timestamp timestamp);
    java.util.List<User> findByCompanyId(Long companyId);
    long countByCompanyId(Long companyId);
    java.util.List<User> findByCreatedAtAfterAndCompanyId(java.sql.Timestamp timestamp, Long companyId);
}
