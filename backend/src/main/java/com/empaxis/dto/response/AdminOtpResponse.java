package com.empaxis.dto.response;

import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public class AdminOtpResponse {

    private String message;
    private int expiresInMinutes;
    private String devOtp;

    public AdminOtpResponse() {
    }

    public AdminOtpResponse(String message, int expiresInMinutes, String devOtp) {
        this.message = message;
        this.expiresInMinutes = expiresInMinutes;
        this.devOtp = devOtp;
    }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }

    public int getExpiresInMinutes() { return expiresInMinutes; }
    public void setExpiresInMinutes(int expiresInMinutes) { this.expiresInMinutes = expiresInMinutes; }

    public String getDevOtp() { return devOtp; }
    public void setDevOtp(String devOtp) { this.devOtp = devOtp; }
}
