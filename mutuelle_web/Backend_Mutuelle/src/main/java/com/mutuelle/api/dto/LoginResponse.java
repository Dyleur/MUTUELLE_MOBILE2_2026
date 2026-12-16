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
}
