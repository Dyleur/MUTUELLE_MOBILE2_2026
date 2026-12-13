package com.mutuelle.api.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class LoginResponse {
    private boolean success;
    private String message;
    private Object data;
    private String accessToken;
    private String refreshToken;
    private String tokenType;
    private Long expiresIn;

    public LoginResponse() {
    }

    public LoginResponse(boolean success, String message, Object data, String accessToken, String refreshToken, String tokenType, Long expiresIn) {
        this.success = success;
        this.message = message;
        this.data = data;
        this.accessToken = accessToken;
        this.refreshToken = refreshToken;
        this.tokenType = tokenType;
        this.expiresIn = expiresIn;
    }

    public LoginResponse(boolean success, String message, Object data) {
        this.success = success;
        this.message = message;
        this.data = data;
    }
}
