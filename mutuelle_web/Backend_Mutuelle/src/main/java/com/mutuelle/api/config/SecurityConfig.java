package com.mutuelle.api.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.Principal;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    public record JwtClaims(String subject, String role, String membreId, String type, long expiresAt) {
    }

    public static class AppPrincipal implements Principal {
        private final String subjectId;
        private final String membreId;
        private final String role;

        public AppPrincipal(String subjectId, String membreId, String role) {
            this.subjectId = subjectId;
            this.membreId = membreId;
            this.role = role;
        }

        public String getSubjectId() {
            return subjectId;
        }

        public String getMembreId() {
            return membreId;
        }

        public String getRole() {
            return role;
        }

        @Override
        public String getName() {
            return subjectId;
        }
    }

    public static class JwtException extends RuntimeException {
        public JwtException(String message) {
            super(message);
        }
    }

    public static class JwtService {

        private static final Base64.Encoder ENCODER = Base64.getUrlEncoder().withoutPadding();
        private static final ObjectMapper JSON = new ObjectMapper();

        private final byte[] key;
        private final long accessExpirationMs;
        private final long refreshExpirationMs;

        public JwtService(String configuredSecret, long accessExpirationMs, long refreshExpirationMs) {
            if (configuredSecret == null || configuredSecret.getBytes(StandardCharsets.UTF_8).length < 32) {
                throw new IllegalStateException("MUTUELLE_JWT_SECRET doit contenir au moins 32 octets");
            }
            if (accessExpirationMs < 1000 || refreshExpirationMs < 1000) {
                throw new IllegalStateException("Les durées de validité JWT doivent être d'au moins une seconde");
            }
            this.accessExpirationMs = accessExpirationMs;
            this.refreshExpirationMs = refreshExpirationMs;
            try {
                this.key = MessageDigest.getInstance("SHA-256")
                        .digest(configuredSecret.getBytes(StandardCharsets.UTF_8));
            } catch (Exception e) {
                throw new IllegalStateException("Algorithme de signature indisponible", e);
            }
        }

        public String generateAccessToken(String subject, String role, String membreId) {
            return generate(subject, role, membreId, "access", accessExpirationMs);
        }

        public String generateRefreshToken(String subject, String role, String membreId) {
            return generate(subject, role, membreId, "refresh", refreshExpirationMs);
        }

        public long getAccessExpirationSeconds() {
            return accessExpirationMs / 1000;
        }

        public JwtClaims verify(String token, String expectedType) {
            if (token == null || token.isBlank()) {
                throw new JwtException("Jeton absent");
            }
            String[] parts = token.split("\\.", -1);
            if (parts.length != 3) {
                throw new JwtException("Jeton mal formé");
            }
            String expectedSignature = sign(parts[0] + "." + parts[1]);
            boolean signatureValid = MessageDigest.isEqual(
                    expectedSignature.getBytes(StandardCharsets.UTF_8),
                    parts[2].getBytes(StandardCharsets.UTF_8));
            if (!signatureValid) {
                throw new JwtException("Signature invalide");
            }
            try {
                JsonNode header = JSON.readTree(Base64.getUrlDecoder().decode(parts[0]));
                if (!"HS256".equals(header.path("alg").asText())
                        || !"JWT".equals(header.path("typ").asText())) {
                    throw new JwtException("Algorithme de signature invalide");
                }
                JsonNode payload = JSON.readTree(Base64.getUrlDecoder().decode(parts[1]));
                String type = textClaim(payload, "type");
                if (expectedType != null && !expectedType.equals(type)) {
                    throw new JwtException("Type de jeton invalide");
                }
                JsonNode expiry = payload.get("exp");
                if (expiry == null || !expiry.canConvertToLong()) {
                    throw new JwtException("Jeton mal formé");
                }
                long expiresAt = expiry.asLong();
                if (expiresAt <= Instant.now().getEpochSecond()) {
                    throw new JwtException("Jeton expiré");
                }
                String subject = textClaim(payload, "sub");
                String role = textClaim(payload, "role");
                String membreId = textClaim(payload, "membreId", true);
                if ("MEMBER".equals(role) && membreId.isBlank()) {
                    throw new JwtException("Jeton membre incomplet");
                }
                return new JwtClaims(
                        subject,
                        role,
                        membreId,
                        type,
                        expiresAt);
            } catch (JwtException e) {
                throw e;
            } catch (IllegalArgumentException e) {
                throw new JwtException("Jeton mal formé");
            } catch (IOException e) {
                throw new JwtException("Jeton mal formé");
            }
        }

        private String generate(String subject, String role, String membreId, String type, long expirationMs) {
            if (subject == null || subject.isBlank() || role == null || role.isBlank()) {
                throw new IllegalArgumentException("Le sujet et le rôle du jeton sont obligatoires");
            }
            long now = Instant.now().getEpochSecond();
            long exp = now + (expirationMs / 1000);
            try {
                String header = ENCODER.encodeToString(JSON.writeValueAsBytes(Map.of("alg", "HS256", "typ", "JWT")));
                String payload = ENCODER.encodeToString(JSON.writeValueAsBytes(Map.of(
                        "sub", subject,
                        "role", role,
                        "membreId", membreId == null ? "" : membreId,
                        "type", type,
                        "jti", UUID.randomUUID().toString(),
                        "iat", now,
                        "exp", exp)));
                String unsigned = header + "." + payload;
                return unsigned + "." + sign(unsigned);
            } catch (IOException e) {
                throw new IllegalStateException("Création du jeton impossible", e);
            }
        }

        private String sign(String data) {
            try {
                Mac mac = Mac.getInstance("HmacSHA256");
                mac.init(new SecretKeySpec(key, "HmacSHA256"));
                return ENCODER.encodeToString(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
            } catch (Exception e) {
                throw new IllegalStateException("Signature du jeton impossible", e);
            }
        }

        private static String textClaim(JsonNode payload, String claim) {
            return textClaim(payload, claim, false);
        }

        private static String textClaim(JsonNode payload, String claim, boolean allowBlank) {
            JsonNode value = payload.get(claim);
            if (value == null || !value.isTextual() || (!allowBlank && value.asText().isBlank())) {
                throw new JwtException("Jeton mal formé");
            }
            return value.asText();
        }
    }

    public static class JwtAuthenticationFilter extends OncePerRequestFilter {

        private static final Logger log = LoggerFactory.getLogger(JwtAuthenticationFilter.class);

        private final JwtService jwtService;

        public JwtAuthenticationFilter(JwtService jwtService) {
            this.jwtService = jwtService;
        }

        @Override
        protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
                throws ServletException, IOException {
            String header = request.getHeader("Authorization");
            if (header != null && header.startsWith("Bearer ")) {
                String token = header.substring(7).trim();
                try {
                    JwtClaims claims = jwtService.verify(token, "access");
                    AppPrincipal principal = new AppPrincipal(claims.subject(), claims.membreId(), claims.role());
                    List<GrantedAuthority> authorities = List.of(new SimpleGrantedAuthority("ROLE_" + claims.role()));
                    Authentication authentication = new UsernamePasswordAuthenticationToken(principal, null, authorities);
                    org.springframework.security.core.context.SecurityContextHolder.getContext().setAuthentication(authentication);
                } catch (RuntimeException e) {
                    log.warn("Jeton refusé [method={}] [uri={}] : {}", request.getMethod(), request.getRequestURI(), e.getMessage());
                    writeJson(response, HttpStatus.UNAUTHORIZED, "Session invalide ou expirée");
                    return;
                }
            }
            filterChain.doFilter(request, response);
        }
    }

    @Bean
    public JwtService jwtService(
            @Value("${app.jwt.secret:}") String secret,
            @Value("${app.jwt.expiration-ms:900000}") long accessExpirationMs,
            @Value("${app.jwt.refresh-expiration-ms:604800000}") long refreshExpirationMs) {
        return new JwtService(secret, accessExpirationMs, refreshExpirationMs);
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http, JwtService jwtService) throws Exception {
        http
                .cors(Customizer.withDefaults())
                .csrf(csrf -> csrf.disable())
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(exceptions -> exceptions
                        .authenticationEntryPoint((request, response, authException) -> {
                            LoggerFactory.getLogger(SecurityConfig.class)
                                    .warn("Accès non authentifié [method={}] [uri={}]", request.getMethod(), request.getRequestURI());
                            writeJson(response, HttpStatus.UNAUTHORIZED, "Non authentifié");
                        })
                        .accessDeniedHandler((AccessDeniedHandler) (request, response, accessDeniedException) -> {
                            LoggerFactory.getLogger(SecurityConfig.class)
                                    .warn("Accès refusé [method={}] [uri={}]", request.getMethod(), request.getRequestURI());
                            writeJson(response, HttpStatus.FORBIDDEN, "Accès refusé pour ce rôle");
                        }))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.POST, "/api/auth/login-membre", "/api/auth/login-administration", "/api/auth/refresh").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/hello", "/swagger-ui/**", "/v3/api-docs/**").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/auth/pin/**").hasRole("MEMBER")
                        .requestMatchers(HttpMethod.POST, "/api/auth/logout", "/api/auth/assistant")
                                .hasAnyRole("SECRETAIRE_GENERAL", "PRESIDENT", "TRESORIER", "COMMISSAIRE_AUX_COMPTES", "MEMBER")
                        .requestMatchers(HttpMethod.POST, "/api/membres").hasRole("SECRETAIRE_GENERAL")
                        .requestMatchers(HttpMethod.PUT, "/api/membres/**").hasAnyRole("SECRETAIRE_GENERAL", "MEMBER")
                        .requestMatchers(HttpMethod.POST, "/api/membres/*/modifier-mot-de-passe").hasAnyRole("SECRETAIRE_GENERAL", "MEMBER")
                        .requestMatchers(HttpMethod.POST, "/api/membres/*/couriel/**").hasAnyRole("SECRETAIRE_GENERAL", "MEMBER")
                        .requestMatchers(HttpMethod.POST, "/api/postes/**").hasRole("SECRETAIRE_GENERAL")
                        .requestMatchers(HttpMethod.PUT, "/api/postes/**").hasRole("SECRETAIRE_GENERAL")
                        .requestMatchers(HttpMethod.POST, "/api/exercices/**").hasRole("SECRETAIRE_GENERAL")
                        .requestMatchers(HttpMethod.PUT, "/api/parametres").hasRole("SECRETAIRE_GENERAL")
                        .requestMatchers(HttpMethod.POST, "/api/aides-parametres/**").hasRole("SECRETAIRE_GENERAL")
                        .requestMatchers(HttpMethod.PUT, "/api/aides-parametres/**").hasRole("SECRETAIRE_GENERAL")
                        .requestMatchers(HttpMethod.DELETE, "/api/aides-parametres/**").hasRole("SECRETAIRE_GENERAL")
                        .requestMatchers(HttpMethod.POST, "/api/simulation/**").hasRole("SECRETAIRE_GENERAL")
                        .requestMatchers(HttpMethod.DELETE, "/api/simulation/**").hasRole("SECRETAIRE_GENERAL")
                        .requestMatchers(HttpMethod.POST, "/api/versements/inscription", "/api/versements/solidarite", "/api/versements/epargne").hasAnyRole("SECRETAIRE_GENERAL", "MEMBER")
                        .requestMatchers(HttpMethod.POST, "/api/versements/*/accepter", "/api/versements/*/refuser").hasRole("SECRETAIRE_GENERAL")
                        .requestMatchers(HttpMethod.POST, "/api/sorties/demande-pret", "/api/sorties/demande-retrait", "/api/sorties/demande-aide").hasAnyRole("SECRETAIRE_GENERAL", "MEMBER")
                        .requestMatchers(HttpMethod.POST, "/api/sorties/*/accepter-sg", "/api/sorties/*/refuser-sg").hasRole("SECRETAIRE_GENERAL")
                        .requestMatchers(HttpMethod.POST, "/api/sorties/*/accepter-tr", "/api/sorties/*/refuser-tr").hasRole("TRESORIER")
                        .requestMatchers(HttpMethod.POST, "/api/sorties/*/confirmer-membre").hasAnyRole("SECRETAIRE_GENERAL", "MEMBER")
                        .requestMatchers(HttpMethod.POST, "/api/remboursements").hasAnyRole("SECRETAIRE_GENERAL", "MEMBER")
                        .requestMatchers(HttpMethod.POST, "/api/remboursements/*/valider", "/api/remboursements/*/refuser").hasRole("SECRETAIRE_GENERAL")
                        .requestMatchers(HttpMethod.POST, "/api/prets/**").hasRole("SECRETAIRE_GENERAL")
                        .requestMatchers(HttpMethod.GET, "/api/membres").hasAnyRole("SECRETAIRE_GENERAL", "PRESIDENT", "TRESORIER", "COMMISSAIRE_AUX_COMPTES")
                        .requestMatchers(HttpMethod.GET, "/api/postes/**", "/api/events/**")
                                .hasAnyRole("SECRETAIRE_GENERAL", "PRESIDENT", "TRESORIER", "COMMISSAIRE_AUX_COMPTES")
                        .requestMatchers(HttpMethod.GET, "/api/simulation/**").hasRole("SECRETAIRE_GENERAL")
                        .requestMatchers(HttpMethod.GET, "/api/versements/membre/*").authenticated()
                        .requestMatchers(HttpMethod.GET, "/api/versements/**", "/api/sorties/**", "/api/remboursements/**")
                                .hasAnyRole("SECRETAIRE_GENERAL", "PRESIDENT", "TRESORIER", "COMMISSAIRE_AUX_COMPTES")
                        .requestMatchers(HttpMethod.GET, "/api/prets").hasAnyRole("SECRETAIRE_GENERAL", "PRESIDENT", "TRESORIER", "COMMISSAIRE_AUX_COMPTES")
                        .requestMatchers(HttpMethod.GET, "/api/prets/*/remboursements", "/api/prets/*/solde", "/api/prets/*/penalite")
                                .authenticated()
                        .requestMatchers(HttpMethod.GET, "/api/prets/**")
                                .hasAnyRole("SECRETAIRE_GENERAL", "PRESIDENT", "TRESORIER", "COMMISSAIRE_AUX_COMPTES")
                        .requestMatchers(HttpMethod.GET, "/api/membres/**").authenticated()
                        .requestMatchers(HttpMethod.GET, "/api/**").authenticated()
                        .requestMatchers(HttpMethod.POST, "/api/**").hasRole("SECRETAIRE_GENERAL")
                        .requestMatchers(HttpMethod.PUT, "/api/**").hasRole("SECRETAIRE_GENERAL")
                        .requestMatchers(HttpMethod.PATCH, "/api/**").hasRole("SECRETAIRE_GENERAL")
                        .requestMatchers(HttpMethod.DELETE, "/api/**").hasRole("SECRETAIRE_GENERAL")
                        .anyRequest().authenticated())
                .addFilterBefore(new JwtAuthenticationFilter(jwtService), UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }

    private static void writeJson(HttpServletResponse response, HttpStatus status, String message) throws IOException {
        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.getWriter().write("{\"success\":false,\"message\":\"" + message + "\"}");
    }
}
