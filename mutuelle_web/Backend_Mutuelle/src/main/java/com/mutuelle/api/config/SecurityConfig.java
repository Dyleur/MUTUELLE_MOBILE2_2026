package com.mutuelle.api.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.Customizer;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.SecurityFilterChain;
import com.mutuelle.api.security.BearerTokenFilter;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private final BearerTokenFilter bearerTokenFilter;

    public SecurityConfig(BearerTokenFilter bearerTokenFilter) {
        this.bearerTokenFilter = bearerTokenFilter;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            .cors(Customizer.withDefaults())
            .csrf(csrf -> csrf.disable())
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/auth/**", "/swagger-ui/**", "/v3/api-docs/**").permitAll()
                .requestMatchers(HttpMethod.POST,
                    "/api/sorties/demande-pret",
                    "/api/sorties/*/accepter-sg", "/api/sorties/*/refuser-sg",
                    "/api/remboursements", "/api/remboursements/*/valider",
                    "/api/remboursements/*/refuser", "/api/prets/*/appliquer-penalite",
                    "/api/prets/verifier-echeances")
                    .hasRole("SECRETAIRE_GENERAL")
                .requestMatchers(HttpMethod.POST, "/api/sorties/*/accepter-tr", "/api/sorties/*/refuser-tr").authenticated()
                .requestMatchers(HttpMethod.GET, "/api/prets").hasAnyRole(
                    "SECRETAIRE_GENERAL", "PRESIDENT", "TRESORIER", "COMMISSAIRE_AUX_COMPTES")
                .requestMatchers(HttpMethod.GET, "/api/remboursements/en-attente").hasAnyRole(
                    "SECRETAIRE_GENERAL", "PRESIDENT", "TRESORIER", "COMMISSAIRE_AUX_COMPTES")
                .requestMatchers(HttpMethod.GET,
                    "/api/prets/*/remboursements", "/api/prets/*/solde", "/api/prets/*/penalite")
                    .authenticated()
                .requestMatchers(HttpMethod.GET, "/api/membres/*/prets", "/api/membres/*/eligible-pret").authenticated()
                .anyRequest().permitAll()
            )
            .addFilterBefore(bearerTokenFilter, UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }
}
