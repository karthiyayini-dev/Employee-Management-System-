package com.empaxis.service.impl;

import com.empaxis.dto.request.*;
import com.empaxis.dto.response.AdminOtpResponse;
import com.empaxis.dto.response.MessageResponse;
import com.empaxis.dto.response.UserSummaryResponse;
import com.empaxis.entity.*;
import com.empaxis.exception.BadRequestException;
import com.empaxis.exception.ForbiddenException;
import com.empaxis.exception.UnauthorizedException;
import com.empaxis.repository.AdminLoginOtpRepository;
import com.empaxis.repository.EmployeeRepository;
import com.empaxis.repository.PasswordResetTokenRepository;
import com.empaxis.repository.UserRepository;
import com.empaxis.security.CustomUserDetails;
import com.empaxis.security.LoginRateLimitFilter;
import com.empaxis.security.SecurityUtils;
import com.empaxis.service.AuditLogService;
import com.empaxis.service.AuthService;
import com.empaxis.util.TokenHashUtil;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class AuthServiceImpl implements AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthServiceImpl.class);
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final AuthenticationManager authenticationManager;
    private final SecurityContextRepository securityContextRepository;
    private final LoginRateLimitFilter loginRateLimitFilter;
    private final UserRepository userRepository;
    private final EmployeeRepository employeeRepository;
    private final PasswordResetTokenRepository tokenRepository;
    private final AdminLoginOtpRepository adminLoginOtpRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditLogService auditLogService;

    private final Set<String> allowedAdminDomains;
    private final int otpExpiryMinutes;
    private final int otpMaxAttempts;
    private final boolean exposeDevOtp;

    public AuthServiceImpl(
            AuthenticationManager authenticationManager,
            SecurityContextRepository securityContextRepository,
            LoginRateLimitFilter loginRateLimitFilter,
            UserRepository userRepository,
            EmployeeRepository employeeRepository,
            PasswordResetTokenRepository tokenRepository,
            AdminLoginOtpRepository adminLoginOtpRepository,
            PasswordEncoder passwordEncoder,
            AuditLogService auditLogService,
            @Value("${app.security.admin.allowed-email-domains:empaxis.com}") String allowedDomainsRaw,
            @Value("${app.security.admin.otp-expiry-minutes:5}") int otpExpiryMinutes,
            @Value("${app.security.admin.otp-max-attempts:5}") int otpMaxAttempts,
            @Value("${app.security.admin.expose-dev-otp:true}") boolean exposeDevOtp
    ) {
        this.authenticationManager = authenticationManager;
        this.securityContextRepository = securityContextRepository;
        this.loginRateLimitFilter = loginRateLimitFilter;
        this.userRepository = userRepository;
        this.employeeRepository = employeeRepository;
        this.tokenRepository = tokenRepository;
        this.adminLoginOtpRepository = adminLoginOtpRepository;
        this.passwordEncoder = passwordEncoder;
        this.auditLogService = auditLogService;
        this.allowedAdminDomains = Arrays.stream(allowedDomainsRaw.split(","))
                .map(String::trim)
                .map(String::toLowerCase)
                .filter(s -> !s.isEmpty())
                .collect(Collectors.toSet());
        this.otpExpiryMinutes = otpExpiryMinutes;
        this.otpMaxAttempts = otpMaxAttempts;
        this.exposeDevOtp = exposeDevOtp;
    }

    @Override
    @Transactional
    public UserSummaryResponse login(
            LoginRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse
    ) {
        String email = request.getEmail().trim();
        userRepository.findByEmailIgnoreCase(email).ifPresent(u -> {
            if (u.getRole() == Role.ADMIN) {
                throw new ForbiddenException("Administrators must sign in using OTP verification.");
            }
        });

        String clientKey = loginRateLimitFilter.extractClientKey(httpRequest);
        try {
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(email, request.getPassword())
            );
            establishSession(authentication, httpRequest, httpResponse);
            loginRateLimitFilter.recordSuccess(clientKey);

            User user = userRepository.findByEmailIgnoreCase(email)
                    .orElseThrow(() -> new UnauthorizedException("Invalid email or password"));
            user.setLastLoginAt(Instant.now());
            userRepository.save(user);

            return buildUserSummary(user);
        } catch (AuthenticationException ex) {
            loginRateLimitFilter.recordFailure(clientKey);
            throw new UnauthorizedException("Invalid email or password");
        }
    }

    @Override
    @Transactional
    public AdminOtpResponse requestAdminOtp(AdminOtpRequest request) {
        String email = request.getEmail().trim().toLowerCase();
        validateAllowedAdminDomain(email);

        User admin = userRepository.findByEmailIgnoreCase(email)
                .filter(u -> u.isActive() && u.getRole() == Role.ADMIN)
                .orElseThrow(() -> new ForbiddenException("No active administrator account found for this email."));

        adminLoginOtpRepository.invalidateActiveOtpsForUser(admin.getId());

        String rawOtp = String.format("%06d", SECURE_RANDOM.nextInt(1_000_000));
        AdminLoginOtp otpEntity = new AdminLoginOtp();
        otpEntity.setUser(admin);
        otpEntity.setOtpHash(TokenHashUtil.sha256Hex(rawOtp));
        otpEntity.setExpiresAt(Instant.now().plus(otpExpiryMinutes, ChronoUnit.MINUTES));
        otpEntity.setAttempts(0);
        otpEntity.setUsed(false);
        adminLoginOtpRepository.save(otpEntity);

        log.info("Admin login OTP generated for {} (expires in {}m): {}", admin.getEmail(), otpExpiryMinutes, rawOtp);

        return new AdminOtpResponse(
                "OTP sent to your administrator email",
                otpExpiryMinutes,
                exposeDevOtp ? rawOtp : null
        );
    }

    @Override
    @Transactional(noRollbackFor = UnauthorizedException.class)
    public UserSummaryResponse verifyAdminOtp(
            AdminOtpVerifyRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse
    ) {
        String email = request.getEmail().trim().toLowerCase();
        validateAllowedAdminDomain(email);

        User admin = userRepository.findByEmailIgnoreCase(email)
                .filter(u -> u.isActive() && u.getRole() == Role.ADMIN)
                .orElseThrow(() -> new ForbiddenException("No active administrator account found for this email."));

        String clientKey = loginRateLimitFilter.extractClientKey(httpRequest);
        AdminLoginOtp otpEntity = adminLoginOtpRepository.findTopByUserIdAndUsedFalseOrderByCreatedAtDesc(admin.getId())
                .orElseThrow(() -> {
                    loginRateLimitFilter.recordFailure(clientKey);
                    return new UnauthorizedException("Invalid or expired OTP");
                });

        if (otpEntity.getExpiresAt().isBefore(Instant.now())) {
            otpEntity.setUsed(true);
            adminLoginOtpRepository.save(otpEntity);
            loginRateLimitFilter.recordFailure(clientKey);
            throw new UnauthorizedException("OTP has expired. Please request a new one.");
        }

        if (otpEntity.getAttempts() >= otpMaxAttempts) {
            otpEntity.setUsed(true);
            adminLoginOtpRepository.save(otpEntity);
            loginRateLimitFilter.recordFailure(clientKey);
            throw new UnauthorizedException("Maximum OTP attempts exceeded. Please request a new OTP.");
        }

        String candidateHash = TokenHashUtil.sha256Hex(request.getOtp().trim());
        if (!candidateHash.equals(otpEntity.getOtpHash())) {
            int updatedAttempts = otpEntity.getAttempts() + 1;
            otpEntity.setAttempts(updatedAttempts);
            if (updatedAttempts >= otpMaxAttempts) {
                otpEntity.setUsed(true);
            }
            adminLoginOtpRepository.save(otpEntity);
            loginRateLimitFilter.recordFailure(clientKey);
            throw new UnauthorizedException("Invalid OTP code");
        }

        otpEntity.setUsed(true);
        adminLoginOtpRepository.save(otpEntity);
        loginRateLimitFilter.recordSuccess(clientKey);

        CustomUserDetails principal = new CustomUserDetails(admin);
        Authentication authentication = new UsernamePasswordAuthenticationToken(
                principal, null, principal.getAuthorities());
        establishSession(authentication, httpRequest, httpResponse);

        admin.setLastLoginAt(Instant.now());
        userRepository.save(admin);

        auditLogService.record(admin, "ADMIN_OTP_LOGIN", "USER", admin.getId(),
                "Administrator signed in via OTP");

        return buildUserSummary(admin);
    }

    @Override
    public MessageResponse logout(HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        HttpSession session = httpRequest.getSession(false);
        if (session != null) {
            session.invalidate();
        }
        SecurityContextHolder.clearContext();

        Cookie sessionCookie = new Cookie("EMPAXIS_SESSION", "");
        sessionCookie.setPath("/");
        sessionCookie.setHttpOnly(true);
        sessionCookie.setMaxAge(0);
        httpResponse.addCookie(sessionCookie);

        return new MessageResponse("Logged out successfully");
    }

    @Override
    @Transactional(readOnly = true)
    public UserSummaryResponse getCurrentUserSummary() {
        Long userId = SecurityUtils.getCurrentUserId();
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new UnauthorizedException("User session is no longer valid"));
        return buildUserSummary(user);
    }

    @Override
    @Transactional
    public MessageResponse changePassword(ChangePasswordRequest request) {
        Long userId = SecurityUtils.getCurrentUserId();
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new UnauthorizedException("Authentication is required"));

        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPasswordHash())) {
            throw new BadRequestException("Current password is incorrect");
        }

        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
        auditLogService.record(user, "CHANGE_PASSWORD", "USER", user.getId(), "User changed password");

        return new MessageResponse("Password changed successfully");
    }

    @Override
    @Transactional
    public MessageResponse forgotPassword(ForgotPasswordRequest request) {
        userRepository.findByEmailIgnoreCase(request.getEmail().trim())
                .filter(User::isActive)
                .ifPresent(user -> {
                    tokenRepository.invalidateActiveTokensForUser(user.getId());
                    String rawToken = TokenHashUtil.generateRawToken();
                    PasswordResetToken token = new PasswordResetToken();
                    token.setUser(user);
                    token.setTokenHash(TokenHashUtil.sha256Hex(rawToken));
                    token.setExpiresAt(Instant.now().plus(15, ChronoUnit.MINUTES));
                    token.setUsed(false);
                    tokenRepository.save(token);
                    log.info("Password reset token generated for user {} (expires in 15m): {}", user.getEmail(), rawToken);
                });

        return new MessageResponse("If an account with that email exists, a password reset link has been generated.");
    }

    @Override
    @Transactional
    public MessageResponse resetPassword(ResetPasswordRequest request) {
        String tokenHash = TokenHashUtil.sha256Hex(request.getToken().trim());
        PasswordResetToken resetToken = tokenRepository.findByTokenHash(tokenHash)
                .orElseThrow(() -> new BadRequestException("Invalid or expired password reset token"));

        if (resetToken.isUsed() || resetToken.getExpiresAt().isBefore(Instant.now())) {
            throw new BadRequestException("Invalid or expired password reset token");
        }

        User user = resetToken.getUser();
        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);

        resetToken.setUsed(true);
        tokenRepository.save(resetToken);

        auditLogService.record(user, "RESET_PASSWORD", "USER", user.getId(), "Password reset via token");
        return new MessageResponse("Password has been reset successfully");
    }

    private void validateAllowedAdminDomain(String email) {
        int atIndex = email.lastIndexOf('@');
        String domain = (atIndex >= 0 && atIndex < email.length() - 1)
                ? email.substring(atIndex + 1).toLowerCase()
                : "";
        if (!allowedAdminDomains.contains(domain)) {
            throw new ForbiddenException("Admin login is restricted to authorized company email domains.");
        }
    }

    private void establishSession(
            Authentication authentication,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse
    ) {
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        securityContextRepository.saveContext(context, httpRequest, httpResponse);
    }

    private UserSummaryResponse buildUserSummary(User user) {
        UserSummaryResponse summary = new UserSummaryResponse();
        summary.setId(user.getId());
        summary.setEmail(user.getEmail());
        summary.setRole(user.getRole());
        summary.setActive(user.isActive());
        summary.setLastLoginAt(user.getLastLoginAt());

        Employee employee = employeeRepository.findByUserId(user.getId()).orElse(null);
        if (employee != null) {
            summary.setEmployeeId(employee.getId());
            summary.setEmployeeCode(employee.getEmployeeCode());
            summary.setFullName(employee.getFirstName() + " " + employee.getLastName());
        } else {
            summary.setFullName("Administrator");
        }
        return summary;
    }
}
