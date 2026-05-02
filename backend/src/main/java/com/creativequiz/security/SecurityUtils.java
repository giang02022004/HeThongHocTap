package com.creativequiz.security;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import java.lang.reflect.Method;

@Component
public class SecurityUtils {

    /**
     * Lấy User ID từ SecurityContext một cách an toàn nhất, 
     * chống lại lỗi ClassLoader của Spring DevTools và lỗi Proxy.
     */
    public static Long getCurrentUserId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            return null;
        }

        Object principal = authentication.getPrincipal();
        if (principal == null || principal.equals("anonymousUser")) return null;

        // Cách 1: Thử ép kiểu trực tiếp (Cách nhanh nhất)
        if (principal instanceof com.creativequiz.security.services.UserDetailsImpl) {
            return ((com.creativequiz.security.services.UserDetailsImpl) principal).getId();
        }

        // Cách 2: Dùng Reflection (Vượt mọi rào cản ClassLoader hoặc Proxy)
        try {
            Method getIdMethod = principal.getClass().getMethod("getId");
            Object id = getIdMethod.invoke(principal);
            if (id != null) {
                return Long.valueOf(id.toString());
            }
        } catch (Exception e) {
            // Không có hàm getId() hoặc principal là String (như username)
        }

        // Cách 3: Lấy từ Name của Authentication (Nếu là ID dạng chuỗi)
        try {
            String name = authentication.getName();
            if (name != null && name.matches("\\d+")) {
                return Long.parseLong(name);
            }
        } catch (Exception e) {
            // Lỗi parse ID
        }

        return null;
    }

    public static Long getCurrentCompanyId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            return null;
        }

        Object principal = authentication.getPrincipal();
        if (principal == null || principal.equals("anonymousUser")) return null;

        if (principal instanceof com.creativequiz.security.services.UserDetailsImpl) {
            return ((com.creativequiz.security.services.UserDetailsImpl) principal).getCompanyId();
        }

        try {
            Method getCompanyIdMethod = principal.getClass().getMethod("getCompanyId");
            Object id = getCompanyIdMethod.invoke(principal);
            if (id != null) {
                return Long.valueOf(id.toString());
            }
        } catch (Exception e) {}

        return null;
    }

    public static String getCurrentRole() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) return null;
        return authentication.getAuthorities().stream()
                .map(a -> a.getAuthority())
                .findFirst()
                .orElse(null);
    }
}
