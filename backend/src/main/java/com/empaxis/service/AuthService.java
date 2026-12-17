package com.empaxis.service;

import com.empaxis.dto.request.AdminOtpRequest;
import com.empaxis.dto.request.AdminOtpVerifyRequest;
import com.empaxis.dto.request.ChangePasswordRequest;
import com.empaxis.dto.request.ForgotPasswordRequest;
import com.empaxis.dto.request.LoginRequest;
import com.empaxis.dto.request.ResetPasswordRequest;
import com.empaxis.dto.response.AdminOtpResponse;
import com.empaxis.dto.response.MessageResponse;
import com.empaxis.dto.response.UserSummaryResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

public interface AuthService {

    UserSummaryResponse login(LoginRequest request, HttpServletRequest httpRequest, HttpServletResponse httpResponse);

    AdminOtpResponse requestAdminOtp(AdminOtpRequest request);

    UserSummaryResponse verifyAdminOtp(AdminOtpVerifyRequest request, HttpServletRequest httpRequest, HttpServletResponse httpResponse);

    MessageResponse logout(HttpServletRequest httpRequest, HttpServletResponse httpResponse);

    UserSummaryResponse getCurrentUserSummary();

    MessageResponse changePassword(ChangePasswordRequest request);

    MessageResponse forgotPassword(ForgotPasswordRequest request);

    MessageResponse resetPassword(ResetPasswordRequest request);
}
