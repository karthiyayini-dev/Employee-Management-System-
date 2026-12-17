package com.empaxis.security;

import com.empaxis.exception.ApiError;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Instant;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class LoginRateLimitFilter extends OncePerRequestFilter {

    private static final Set<String> RATE_LIMITED_PATHS = Set.of(
            "/api/auth/login",
            "/api/auth/admin/request-otp",
            "/api/auth/admin/verify-otp"
    );

    private final int maxAttempts;
    private final long windowMillis;
    private final ObjectMapper objectMapper;
    private final Map<String, AttemptWindow> attempts = new ConcurrentHashMap<>();

    public LoginRateLimitFilter(
            @Value("${app.security.login.max-attempts:5}") int maxAttempts,
            @Value("${app.security.login.window-minutes:15}") long windowMinutes,
            ObjectMapper objectMapper
    ) {
        this.maxAttempts = maxAttempts;
        this.windowMillis = windowMinutes * 60_000L;
        this.objectMapper = objectMapper;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        if (HttpMethod.POST.matches(request.getMethod()) && RATE_LIMITED_PATHS.contains(request.getRequestURI())) {
            String key = extractClientKey(request);
            if (isBlocked(key)) {
                response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
                response.setContentType(MediaType.APPLICATION_JSON_VALUE);
                ApiError error = new ApiError(
                        HttpStatus.TOO_MANY_REQUESTS.value(),
                        HttpStatus.TOO_MANY_REQUESTS.getReasonPhrase(),
                        "Too many failed login attempts. Please try again later.",
                        request.getRequestURI()
                );
                objectMapper.writeValue(response.getWriter(), error);
                return;
            }
        }
        filterChain.doFilter(request, response);
    }

    public boolean isBlocked(String key) {
        AttemptWindow window = attempts.get(key);
        if (window == null) {
            return false;
        }
        long now = Instant.now().toEpochMilli();
        if (now - window.windowStartMillis > windowMillis) {
            attempts.remove(key);
            return false;
        }
        return window.count >= maxAttempts;
    }

    public void recordFailure(String key) {
        long now = Instant.now().toEpochMilli();
        attempts.compute(key, (k, existing) -> {
            if (existing == null || now - existing.windowStartMillis > windowMillis) {
                return new AttemptWindow(now, 1);
            }
            return new AttemptWindow(existing.windowStartMillis, existing.count + 1);
        });
    }

    public void recordSuccess(String key) {
        attempts.remove(key);
    }

    public void clearAll() {
        attempts.clear();
    }

    public String extractClientKey(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr() != null ? request.getRemoteAddr() : "unknown";
    }

    private record AttemptWindow(long windowStartMillis, int count) {
    }
}
