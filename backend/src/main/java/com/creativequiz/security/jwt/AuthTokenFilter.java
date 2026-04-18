package com.creativequiz.security.jwt;

import com.creativequiz.security.services.UserDetailsServiceImpl;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;
import java.io.IOException;

public class AuthTokenFilter extends OncePerRequestFilter {
  @Autowired
  private JwtUtils jwtUtils;

  @Autowired
  private UserDetailsServiceImpl userDetailsService;

  private static final Logger logger = LoggerFactory.getLogger(AuthTokenFilter.class);

  @Override
  protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
      throws ServletException, IOException {
    try {
      String jwt = parseJwt(request);
      if (jwt != null) {
        logger.info("JWT found in request: {}", jwt);
        if (jwtUtils.validateJwtToken(jwt)) {
          String userIdStr = jwtUtils.getUserIdFromJwtToken(jwt);
          logger.info("JWT validated for User ID: {}", userIdStr);
          
          if (userIdStr != null && userIdStr.matches("\\d+")) {
            Long userId = Long.parseLong(userIdStr);
            UserDetails userDetails = userDetailsService.loadUserById(userId);
            UsernamePasswordAuthenticationToken authentication =
                new UsernamePasswordAuthenticationToken(
                    userDetails,
                    null,
                    userDetails.getAuthorities());
            authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));

            SecurityContextHolder.getContext().setAuthentication(authentication);
            logger.info("User {} successfully authenticated.", userId);
          }
        } else {
          logger.warn("JWT validation failed for the provided token: {}", jwt.substring(0, Math.min(jwt.length(), 10)) + "...");
        }
      } else {
        // Log if no token found but accessing protected resource (though this filter runs for all)
        String path = request.getRequestURI();
        if (!path.contains("/api/auth/")) {
           logger.debug("No JWT found in request for path: {}", path);
        }
      }
    } catch (Exception e) {
      logger.error("SYSTEM ERROR: Failed to set authentication - This might be due to a corrupt token or invalid User ID transition. Detail: {}", e.getMessage(), e);
    }

    filterChain.doFilter(request, response);
  }

  private String parseJwt(HttpServletRequest request) {
    String headerAuth = request.getHeader("Authorization");

    if (StringUtils.hasText(headerAuth) && headerAuth.startsWith("Bearer ")) {
      return headerAuth.substring(7);
    }

    return jwtUtils.getJwtFromCookies(request);
  }
}
