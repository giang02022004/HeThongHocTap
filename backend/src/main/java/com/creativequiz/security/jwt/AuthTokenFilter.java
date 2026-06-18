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
        if (jwtUtils.validateJwtToken(jwt)) {
          String userIdStr = jwtUtils.getUserIdFromJwtToken(jwt);
          
          if (userIdStr != null && userIdStr.matches("\\d+")) {
            Long userId = Long.parseLong(userIdStr);
            try {
              UserDetails userDetails = userDetailsService.loadUserById(userId);
              UsernamePasswordAuthenticationToken authentication =
                  new UsernamePasswordAuthenticationToken(
                      userDetails,
                      null,
                      userDetails.getAuthorities());
              authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));

              SecurityContextHolder.getContext().setAuthentication(authentication);
            } catch (Exception e) {
              logger.warn("Could not load user by ID {}. Proceeding as anonymous.", userId);
            }
          }
        }
      }
    } catch (Exception e) {
      logger.error("Cannot set user authentication: {}", e.getMessage());
    }

    filterChain.doFilter(request, response);
  }

  private String parseJwt(HttpServletRequest request) {
    String headerAuth = request.getHeader("Authorization");
    String token = null;

    if (StringUtils.hasText(headerAuth) && headerAuth.startsWith("Bearer ")) {
      token = headerAuth.substring(7).trim();
    } else {
      token = jwtUtils.getJwtFromCookies(request);
    }

    if (token != null && !token.isEmpty() && !token.equals("null") && !token.equals("undefined")) {
      return token;
    }
    return null;
  }
}
