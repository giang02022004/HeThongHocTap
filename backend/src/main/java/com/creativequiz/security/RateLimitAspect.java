package com.creativequiz.security;

import jakarta.servlet.http.HttpServletRequest;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Rate Limiter đơn giản dùng AOP + ConcurrentHashMap.
 * Không cần thêm thư viện ngoài — phù hợp với hệ thống vừa nhỏ.
 *
 * Giới hạn mặc định:
 *  - Login:   10 lần / phút / IP
 *  - Signup:  5  lần / phút / IP
 *  - AI chat: 20 lần / phút / IP
 */
@Aspect
@Component
public class RateLimitAspect {

    // key = "TYPE:IP", value = [count, windowStartMs]
    private final ConcurrentHashMap<String, long[]> counter = new ConcurrentHashMap<>();

    private static final long WINDOW_MS = 60_000L; // 1 phút

    // ── Login ─────────────────────────────────────────────────────────────────
    @Around("execution(* com.creativequiz.controllers.AuthController.dangNhap(..))")
    public Object rateLimitLogin(ProceedingJoinPoint pjp) throws Throwable {
        return checkLimit(pjp, "LOGIN", 10);
    }

    // ── Signup ────────────────────────────────────────────────────────────────
    @Around("execution(* com.creativequiz.controllers.AuthController.dangKy(..))")
    public Object rateLimitSignup(ProceedingJoinPoint pjp) throws Throwable {
        return checkLimit(pjp, "SIGNUP", 5);
    }

    // ── AI Chat ───────────────────────────────────────────────────────────────
    @Around("execution(* com.creativequiz.controllers.AiController.chat(..))")
    public Object rateLimitAiChat(ProceedingJoinPoint pjp) throws Throwable {
        return checkLimit(pjp, "AI_CHAT", 20);
    }

    // ─────────────────────────────────────────────────────────────────────────

    private Object checkLimit(ProceedingJoinPoint pjp, String type, int maxPerMin) throws Throwable {
        String ip = getClientIp();
        String key = type + ":" + ip;
        long now = System.currentTimeMillis();

        counter.compute(key, (k, v) -> {
            if (v == null || now - v[1] > WINDOW_MS) {
                return new long[]{1, now};   // Reset window
            }
            v[0]++;
            return v;
        });

        long[] state = counter.get(key);
        if (state != null && state[0] > maxPerMin) {
            return ResponseEntity.status(429)
                    .body(Map.of("message",
                            "Quá nhiều yêu cầu! Vui lòng thử lại sau " +
                            Math.max(1, (WINDOW_MS - (now - state[1])) / 1000) + " giây."));
        }

        return pjp.proceed();
    }

    private String getClientIp() {
        try {
            ServletRequestAttributes attrs =
                    (ServletRequestAttributes) RequestContextHolder.currentRequestAttributes();
            HttpServletRequest request = attrs.getRequest();
            String xff = request.getHeader("X-Forwarded-For");
            if (xff != null && !xff.isEmpty()) {
                return xff.split(",")[0].trim();
            }
            return request.getRemoteAddr();
        } catch (Exception e) {
            return "unknown";
        }
    }
}
