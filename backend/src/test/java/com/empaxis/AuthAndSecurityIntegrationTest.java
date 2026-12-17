package com.empaxis;

import com.empaxis.dto.request.*;
import com.empaxis.entity.AdminLoginOtp;
import com.empaxis.entity.PasswordResetToken;
import com.empaxis.entity.Role;
import com.empaxis.entity.User;
import com.empaxis.repository.AdminLoginOtpRepository;
import com.empaxis.repository.AuditLogRepository;
import com.empaxis.repository.PasswordResetTokenRepository;
import com.empaxis.repository.UserRepository;
import com.empaxis.security.LoginRateLimitFilter;
import com.empaxis.util.TokenHashUtil;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

import static org.hamcrest.Matchers.containsString;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@DirtiesContext(classMode = DirtiesContext.ClassMode.BEFORE_CLASS)
@Transactional
class AuthAndSecurityIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private PasswordResetTokenRepository tokenRepository;
    @Autowired private AdminLoginOtpRepository adminLoginOtpRepository;
    @Autowired private AuditLogRepository auditLogRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private LoginRateLimitFilter loginRateLimitFilter;

    private User adminUser;
    private User employeeUser;

    @BeforeEach
    void setUp() {
        loginRateLimitFilter.clearAll();

        adminUser = new User();
        adminUser.setEmail("admin@empaxis.com");
        adminUser.setPasswordHash(passwordEncoder.encode("AdminPass123!"));
        adminUser.setRole(Role.ADMIN);
        adminUser.setActive(true);
        adminUser = userRepository.save(adminUser);

        employeeUser = new User();
        employeeUser.setEmail("employee@empaxis.com");
        employeeUser.setPasswordHash(passwordEncoder.encode("EmpPass123!"));
        employeeUser.setRole(Role.EMPLOYEE);
        employeeUser.setActive(true);
        employeeUser = userRepository.save(employeeUser);
    }

    @Test
    void csrfEndpointIssuesXsrfCookie() throws Exception {
        mockMvc.perform(get("/api/auth/csrf"))
                .andExpect(status().isOk())
                .andExpect(header().string("Set-Cookie", containsString("XSRF-TOKEN=")))
                .andExpect(jsonPath("$.token").isNotEmpty());
    }

    @Test
    void postWithoutCsrfTokenIsRejectedWith403() throws Exception {
        LoginRequest req = new LoginRequest();
        req.setEmail("employee@empaxis.com");
        req.setPassword("EmpPass123!");

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isForbidden());
    }

    @Test
    void employeeLoginSessionHydrationAndLogoutFlow() throws Exception {
        LoginRequest req = new LoginRequest();
        req.setEmail("employee@empaxis.com");
        req.setPassword("EmpPass123!");

        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("employee@empaxis.com"))
                .andExpect(jsonPath("$.role").value("EMPLOYEE"))
                .andReturn();

        MockHttpSession session = (MockHttpSession) loginResult.getRequest().getSession(false);

        mockMvc.perform(get("/api/auth/me").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("employee@empaxis.com"));

        mockMvc.perform(post("/api/auth/logout").with(csrf()).session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Logged out successfully"));

        mockMvc.perform(get("/api/auth/me").session(session))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void adminCannotLoginWithPasswordOnStandardLoginEndpoint() throws Exception {
        LoginRequest req = new LoginRequest();
        req.setEmail("admin@empaxis.com");
        req.setPassword("AdminPass123!");

        mockMvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Administrators must sign in using OTP verification."));
    }

    @Test
    void adminOtpRejectsDisallowedDomainAndNonAdminUsers() throws Exception {
        AdminOtpRequest disallowed = new AdminOtpRequest();
        disallowed.setEmail("admin@gmail.com");

        mockMvc.perform(post("/api/auth/admin/request-otp")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(disallowed)))
                .andExpect(status().isForbidden());

        AdminOtpRequest nonAdmin = new AdminOtpRequest();
        nonAdmin.setEmail("employee@empaxis.com");

        mockMvc.perform(post("/api/auth/admin/request-otp")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(nonAdmin)))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminOtpRequestAndVerifyEstablishesSessionAndAuditLog() throws Exception {
        AdminOtpRequest otpReq = new AdminOtpRequest();
        otpReq.setEmail("admin@empaxis.com");

        MvcResult otpResult = mockMvc.perform(post("/api/auth/admin/request-otp")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(otpReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.expiresInMinutes").value(5))
                .andExpect(jsonPath("$.devOtp").isNotEmpty())
                .andReturn();

        JsonNode body = objectMapper.readTree(otpResult.getResponse().getContentAsString());
        String devOtp = body.get("devOtp").asText();

        AdminOtpVerifyRequest verifyReq = new AdminOtpVerifyRequest();
        verifyReq.setEmail("admin@empaxis.com");
        verifyReq.setOtp(devOtp);

        MvcResult verifyResult = mockMvc.perform(post("/api/auth/admin/verify-otp")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(verifyReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("admin@empaxis.com"))
                .andExpect(jsonPath("$.role").value("ADMIN"))
                .andReturn();

        MockHttpSession session = (MockHttpSession) verifyResult.getRequest().getSession(false);
        mockMvc.perform(get("/api/auth/me").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("ADMIN"));

        assertTrue(auditLogRepository.findAll().stream()
                .anyMatch(a -> "ADMIN_OTP_LOGIN".equals(a.getAction())));

        // Reusing the same OTP must be rejected
        mockMvc.perform(post("/api/auth/admin/verify-otp")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(verifyReq)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void adminOtpRejectsInvalidAndExpiredOtp() throws Exception {
        AdminOtpRequest otpReq = new AdminOtpRequest();
        otpReq.setEmail("admin@empaxis.com");

        mockMvc.perform(post("/api/auth/admin/request-otp")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(otpReq)))
                .andExpect(status().isOk());

        AdminOtpVerifyRequest wrongOtp = new AdminOtpVerifyRequest();
        wrongOtp.setEmail("admin@empaxis.com");
        wrongOtp.setOtp("000000");

        mockMvc.perform(post("/api/auth/admin/verify-otp")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(wrongOtp)))
                .andExpect(status().isUnauthorized());

        AdminLoginOtp expiredOtp = new AdminLoginOtp();
        expiredOtp.setUser(adminUser);
        expiredOtp.setOtpHash(TokenHashUtil.sha256Hex("654321"));
        expiredOtp.setExpiresAt(Instant.now().minus(1, ChronoUnit.MINUTES));
        expiredOtp.setUsed(false);
        adminLoginOtpRepository.save(expiredOtp);

        AdminOtpVerifyRequest expiredReq = new AdminOtpVerifyRequest();
        expiredReq.setEmail("admin@empaxis.com");
        expiredReq.setOtp("654321");

        mockMvc.perform(post("/api/auth/admin/verify-otp")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(expiredReq)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void loginRateLimiterBlocksAfterMaxFailedAttempts() throws Exception {
        LoginRequest bad = new LoginRequest();
        bad.setEmail("employee@empaxis.com");
        bad.setPassword("WrongPassword!");

        for (int i = 0; i < 5; i++) {
            mockMvc.perform(post("/api/auth/login")
                            .with(csrf())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(bad)))
                    .andExpect(status().isUnauthorized());
        }

        mockMvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(bad)))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.status").value(429));
    }

    @Test
    void changePasswordVerifiesCurrentPasswordAndUpdatesHash() throws Exception {
        LoginRequest loginReq = new LoginRequest();
        loginReq.setEmail("employee@empaxis.com");
        loginReq.setPassword("EmpPass123!");

        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginReq)))
                .andExpect(status().isOk())
                .andReturn();
        MockHttpSession session = (MockHttpSession) loginResult.getRequest().getSession(false);

        ChangePasswordRequest wrongCurrent = new ChangePasswordRequest();
        wrongCurrent.setCurrentPassword("WrongCurrent123!");
        wrongCurrent.setNewPassword("NewStrongPass1!");

        mockMvc.perform(post("/api/auth/change-password")
                        .with(csrf())
                        .session(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(wrongCurrent)))
                .andExpect(status().isBadRequest());

        ChangePasswordRequest valid = new ChangePasswordRequest();
        valid.setCurrentPassword("EmpPass123!");
        valid.setNewPassword("NewStrongPass1!");

        mockMvc.perform(post("/api/auth/change-password")
                        .with(csrf())
                        .session(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(valid)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Password changed successfully"));
    }

    @Test
    void forgotAndResetPasswordFlow() throws Exception {
        ForgotPasswordRequest forgot = new ForgotPasswordRequest();
        forgot.setEmail("nonexistent@empaxis.com");

        mockMvc.perform(post("/api/auth/forgot-password")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(forgot)))
                .andExpect(status().isOk());

        String rawToken = TokenHashUtil.generateRawToken();
        PasswordResetToken prt = new PasswordResetToken();
        prt.setUser(employeeUser);
        prt.setTokenHash(TokenHashUtil.sha256Hex(rawToken));
        prt.setExpiresAt(Instant.now().plus(15, ChronoUnit.MINUTES));
        prt.setUsed(false);
        tokenRepository.save(prt);

        ResetPasswordRequest reset = new ResetPasswordRequest();
        reset.setToken(rawToken);
        reset.setNewPassword("ResetPass123!");

        mockMvc.perform(post("/api/auth/reset-password")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(reset)))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/auth/reset-password")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(reset)))
                .andExpect(status().isBadRequest());
    }
}
