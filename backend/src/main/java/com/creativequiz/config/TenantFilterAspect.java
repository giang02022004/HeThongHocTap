package com.creativequiz.config;

import com.creativequiz.security.services.UserDetailsImpl;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.aspectj.lang.annotation.Aspect;
import org.aspectj.lang.annotation.Before;
import org.hibernate.Session;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

@Aspect
@Component
public class TenantFilterAspect {

    @PersistenceContext
    private EntityManager entityManager;

    @Before("execution(* com.creativequiz.repository.*.*(..)) || execution(* com.creativequiz.services.*.*(..))")
    public void enableTenantFilter() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (entityManager == null) return;
        
        Session session = entityManager.unwrap(Session.class);
        if (session != null) {
            if (authentication != null && authentication.getPrincipal() instanceof UserDetailsImpl) {
                UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
                Long companyId = userDetails.getCompanyId();
                if (companyId != null) {
                    session.enableFilter("tenantFilter").setParameter("companyId", companyId);
                } else {
                    // Public user: only show public content
                    session.enableFilter("tenantFilter").setParameter("companyId", -1L);
                }
            } else {
                // Unauthenticated user: only show public content
                session.enableFilter("tenantFilter").setParameter("companyId", -1L);
            }
        }
    }
}
