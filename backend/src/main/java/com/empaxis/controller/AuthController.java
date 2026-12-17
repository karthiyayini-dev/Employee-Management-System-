package com.empaxis.controller;

import com.empaxis.dto.request.AdminOtpRequest;
import com.empaxis.dto.request.AdminOtpVerifyRequest;
import com.empaxis.dto.request.ChangePasswordRequest;
import com.empaxis.dto.request.ForgotPasswordRequest;
import com.empaxis.dto.request.LoginRequest;
import com.empaxis.dto.request.ResetPasswordRequest;
import com.empaxis.dto.response.AdminOtpResponse;
import com.empaxis.dto.response.MessageResponse;
import com.empaxis.dto.response.UserSummaryResponse;
import com.empaxis.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @GetMapping("/csrf")
    public ResponseEntity<Map<String, String>> csrf(CsrfToken token) {
        return ResponseEntity.ok(Map.of(
                "headerName", token.getHeaderName(),
                "parameterName", token.getParameterName(),
                "token", token.getToken()
        ));
    }

    @PostMapping("/login")
    public ResponseEntity<UserSummaryResponse> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse
    ) {
        return ResponseEntity.ok(authService.login(request, httpRequest, httpResponse));
    }

    @PostMapping("/admin/request-otp")
    public ResponseEntity<AdminOtpResponse> requestAdminOtp(@Valid @RequestBody AdminOtpRequest request) {
        return ResponseEntity.ok(authService.requestAdminOtp(request));
    }

    @PostMapping("/admin/verify-otp")
    public ResponseEntity<UserSummaryResponse> verifyAdminOtp(
            @Valid @RequestBody AdminOtpVerifyRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse
    ) {
        return ResponseEntity.ok(authService.verifyAdminOtp(request, httpRequest, httpResponse));
    }

    @PostMapping("/logout")
    public ResponseEntity<MessageResponse> logout(
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse
    ) {
        return ResponseEntity.ok(authService.logout(httpRequest, httpResponse));
    }

    @GetMapping("/me")
    public ResponseEntity<UserSummaryResponse> me() {
        return ResponseEntity.ok(authService.getCurrentUserSummary());
    }

    @PostMapping("/change-password")
    public ResponseEntity<MessageResponse> changePassword(@Valid @RequestBody ChangePasswordRequest request) {
        return ResponseEntity.ok(authService.changePassword(request));
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<MessageResponse> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        return ResponseEntity.ok(authService.forgotPassword(request));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<MessageResponse> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        return ResponseEntity.ok(authService.resetPassword(request));
    }
}
