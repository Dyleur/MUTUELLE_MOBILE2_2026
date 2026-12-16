package com.mutuelle.api.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import tools.jackson.databind.json.JsonMapper;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;

/** Short-lived HS256 bearer tokens for the existing member and Poste accounts. */
@Service
public class AccessTokenService {
    private static final long TOKEN_TTL_SECONDS = 3600;
    private static final Base64.Encoder ENCODER = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder DECODER = Base64.getUrlDecoder();

    private final JsonMapper objectMapper;
    private final byte[] secret;

    public AccessTokenService(JsonMapper objectMapper,
            @Value("${mutuelle.security.jwt-secret:}") String configuredSecret) {
        this.objectMapper = objectMapper;
        this.secret = configuredSecret.getBytes(StandardCharsets.UTF_8);
        requireSecret();
    }

    public String issue(String subject, String role, String accountType) {
        try {
            String header = ENCODER.encodeToString(objectMapper.writeValueAsBytes(Map.of("alg", "HS256", "typ", "JWT")));
            String payload = ENCODER.encodeToString(objectMapper.writeValueAsBytes(Map.of(
                    "sub", subject, "role", role, "kind", accountType,
                    "iat", Instant.now().getEpochSecond(),
                    "exp", Instant.now().plusSeconds(TOKEN_TTL_SECONDS).getEpochSecond())));
            String unsigned = header + "." + payload;
            return unsigned + "." + ENCODER.encodeToString(sign(unsigned));
        } catch (Exception e) {
            throw new IllegalStateException("Impossible de créer le jeton d'accès.", e);
        }
    }

    public TokenClaims verify(String token) {
        try {
            String[] parts = token.split("\\.", -1);
            if (parts.length != 3) return null;
            Map<?, ?> header = objectMapper.readValue(DECODER.decode(parts[0]), Map.class);
            if (!"HS256".equals(header.get("alg")) || !"JWT".equals(header.get("typ"))) return null;
            byte[] expected = sign(parts[0] + "." + parts[1]);
            byte[] actual = DECODER.decode(parts[2]);
            if (!java.security.MessageDigest.isEqual(expected, actual)) return null;
            Map<?, ?> claims = objectMapper.readValue(DECODER.decode(parts[1]), Map.class);
            String subject = String.valueOf(claims.get("sub"));
            String role = String.valueOf(claims.get("role"));
            String kind = String.valueOf(claims.get("kind"));
            long expiry = Long.parseLong(String.valueOf(claims.get("exp")));
            if (subject.isBlank() || role.isBlank() || Instant.now().getEpochSecond() >= expiry) return null;
            return new TokenClaims(subject, role, kind);
        } catch (Exception e) {
            return null;
        }
    }

    private byte[] sign(String value) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret, "HmacSHA256"));
        return mac.doFinal(value.getBytes(StandardCharsets.US_ASCII));
    }

    private void requireSecret() {
        if (secret.length < 32) {
            throw new IllegalStateException("MUTUELLE_JWT_SECRET doit contenir au moins 32 caractères.");
        }
    }

    public record TokenClaims(String subject, String role, String accountType) { }
}
