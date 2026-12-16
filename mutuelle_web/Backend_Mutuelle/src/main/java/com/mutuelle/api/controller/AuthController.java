package com.mutuelle.api.controller;

import com.mutuelle.api.config.SecurityConfig;
import com.mutuelle.api.dto.LoginRequest;
import com.mutuelle.api.dto.LoginResponse;
import com.mutuelle.api.entity.Membre;
import com.mutuelle.api.entity.ParametresGeneraux;
import com.mutuelle.api.entity.Poste;
import com.mutuelle.api.service.ExerciceService;
import com.mutuelle.api.service.MembreService;
import com.mutuelle.api.service.ParametresGenerauxService;
import com.mutuelle.api.service.PosteService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "*")
public class AuthController {

    private static final Logger log = LoggerFactory.getLogger(AuthController.class);

    @Autowired
    private MembreService membreService;

    @Autowired
    private PosteService posteService;

    @Autowired
    private SecurityConfig.JwtService jwtService;

    @Autowired
    private ParametresGenerauxService parametresGenerauxService;

    @Autowired
    private ExerciceService exerciceService;

    @Value("${app.assistant.api-key:}")
    private String assistantApiKey;

    @Value("${app.assistant.model:gemini-2.0-flash}")
    private String assistantModel;

    private final RestClient restClient = RestClient.create();

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RefreshRequest {
        private String refreshToken;
        private String refresh;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PinRequest {
        @NotBlank(message = "Le code PIN est obligatoire")
        @Pattern(regexp = "\\d{4,6}", message = "Le code PIN doit contenir 4 à 6 chiffres")
        private String pin;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AssistantRequest {
        @NotBlank(message = "Le message est obligatoire")
        private String message;
    }

    @PostMapping("/login-membre")
    public ResponseEntity<LoginResponse> loginMembre(@Valid @RequestBody LoginRequest request) {
        Optional<Membre> membreOpt = membreService.loginMembre(request.getLogin(), request.getPassword());
        if (membreOpt.isPresent()) {
            Membre membre = membreOpt.get();
            log.info("Connexion membre réussie [membreId={}]", membre.getId());
            return ResponseEntity.ok(LoginResponse.builder()
                    .success(true)
                    .message("Connexion réussie en tant que membre")
                    .data(membre)
                    .accessToken(jwtService.generateAccessToken(membre.getId(), "MEMBER", membre.getId()))
                    .refreshToken(jwtService.generateRefreshToken(membre.getId(), "MEMBER", membre.getId()))
                    .tokenType("Bearer")
                    .expiresIn(jwtService.getAccessExpirationSeconds())
                    .build());
        }
        log.warn("Échec de connexion membre [login={}]", request.getLogin());
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(LoginResponse.builder()
                .success(false)
                .message("Adresse courriel ou mot de passe incorrect")
                .build());
    }

    @PostMapping("/login-administration")
    public ResponseEntity<LoginResponse> loginAdministration(@Valid @RequestBody LoginRequest request) {
        Optional<Poste> posteOpt = posteService.loginAdministration(request.getLogin(), request.getPassword());
        if (posteOpt.isPresent()) {
            Poste poste = posteOpt.get();
            String role = poste.getIntitule().name();
            String membreId = poste.getMembre() != null ? poste.getMembre().getId() : null;
            log.info("Connexion administration réussie [posteId={}] [role={}]", poste.getId(), role);
            return ResponseEntity.ok(LoginResponse.builder()
                    .success(true)
                    .message("Connexion réussie au compte à responsabilité : " + poste.getIntitule())
                    .data(poste)
                    .accessToken(jwtService.generateAccessToken(poste.getId(), role, membreId))
                    .refreshToken(jwtService.generateRefreshToken(poste.getId(), role, membreId))
                    .tokenType("Bearer")
                    .expiresIn(jwtService.getAccessExpirationSeconds())
                    .build());
        }
        log.warn("Échec de connexion administration [login={}]", request.getLogin());
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(LoginResponse.builder()
                .success(false)
                .message("Identifiant (login) ou mot de passe de poste incorrect")
                .build());
    }

    @PostMapping("/refresh")
    public ResponseEntity<LoginResponse> refresh(@RequestBody RefreshRequest request) {
        String token = request.getRefreshToken() != null ? request.getRefreshToken() : request.getRefresh();
        try {
            SecurityConfig.JwtClaims claims = jwtService.verify(token, "refresh");
            if ("MEMBER".equals(claims.role())) {
                Optional<Membre> membre = membreService.getMembreById(claims.membreId());
                if (membre.isEmpty()
                        || Boolean.FALSE.equals(membre.get().getActif())
                        || !claims.subject().equals(membre.get().getId())) {
                    throw new SecurityConfig.JwtException("Compte membre inactif ou invalide");
                }
            }
            log.info("Renouvellement de jeton [role={}]", claims.role());
            return ResponseEntity.ok(LoginResponse.builder()
                    .success(true)
                    .message("Jeton renouvelé")
                    .accessToken(jwtService.generateAccessToken(claims.subject(), claims.role(), claims.membreId()))
                    .refreshToken(jwtService.generateRefreshToken(claims.subject(), claims.role(), claims.membreId()))
                    .tokenType("Bearer")
                    .expiresIn(jwtService.getAccessExpirationSeconds())
                    .build());
        } catch (RuntimeException e) {
            log.warn("Renouvellement de jeton refusé : {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(LoginResponse.builder()
                    .success(false)
                    .message("Jeton de renouvellement invalide ou expiré")
                    .build());
        }
    }

    @PostMapping("/logout")
    public ResponseEntity<LoginResponse> logout() {
        SecurityConfig.AppPrincipal principal = currentPrincipal();
        if (principal != null) {
            log.info("Déconnexion [role={}]", principal.getRole());
        }
        return ResponseEntity.ok(LoginResponse.builder()
                .success(true)
                .message("Déconnecté")
                .build());
    }

    @PostMapping("/pin/define")
    public ResponseEntity<LoginResponse> definePin(@Valid @RequestBody PinRequest request) {
        String membreId = currentMembreId();
        if (membreId == null || membreId.isBlank()) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(LoginResponse.builder()
                    .success(false)
                    .message("Aucun membre associé à la session")
                    .build());
        }
        try {
            membreService.definirPin(membreId, request.getPin());
            return ResponseEntity.ok(LoginResponse.builder()
                    .success(true)
                    .message("Code PIN enregistré")
                    .build());
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(LoginResponse.builder()
                    .success(false)
                    .message(e.getMessage())
                    .build());
        }
    }

    @PostMapping("/pin/verify")
    public ResponseEntity<LoginResponse> verifyPin(@Valid @RequestBody PinRequest request) {
        String membreId = currentMembreId();
        if (membreId == null || membreId.isBlank()) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(LoginResponse.builder()
                    .success(false)
                    .message("Aucun membre associé à la session")
                    .build());
        }
        try {
            boolean valid = membreService.verifierPin(membreId, request.getPin());
            if (valid) {
                return ResponseEntity.ok(LoginResponse.builder()
                        .success(true)
                        .message("Code PIN vérifié")
                        .build());
            }
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(LoginResponse.builder()
                    .success(false)
                    .message("Code PIN incorrect")
                    .build());
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS).body(LoginResponse.builder()
                    .success(false)
                    .message(e.getMessage())
                    .build());
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(LoginResponse.builder()
                    .success(false)
                    .message(e.getMessage())
                    .build());
        }
    }

    @PostMapping("/assistant")
    public ResponseEntity<String> assistant(@Valid @RequestBody AssistantRequest request) {
        SecurityConfig.AppPrincipal principal = currentPrincipal();
        if (principal == null) {
            return jsonError(HttpStatus.UNAUTHORIZED, "Non authentifié");
        }
        if (assistantApiKey == null || assistantApiKey.isBlank()) {
            log.error("Relais assistant non configuré : clé serveur absente");
            return jsonError(HttpStatus.SERVICE_UNAVAILABLE, "Assistant non configuré côté serveur");
        }
        String context = buildAssistantContext(principal);
        Map<String, Object> providerRequest = Map.of(
                "systemInstruction", Map.of("parts", List.of(Map.of("text",
                        "Tu es l'assistant de la mutuelle. Réponds en français, de façon concise et professionnelle, uniquement à partir du contexte fourni.\n\n" + context))),
                "contents", List.of(Map.of("parts", List.of(Map.of("text", request.getMessage())))));
        try {
            String providerResponse = restClient.post()
                    .uri("https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent", assistantModel)
                    .header("x-goog-api-key", assistantApiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(providerRequest)
                    .retrieve()
                    .body(String.class);
            log.info("Relais assistant exécuté [role={}]", principal.getRole());
            return ResponseEntity.ok()
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(providerResponse);
        } catch (RestClientResponseException e) {
            log.warn("Relais assistant refusé par le fournisseur [role={}] [statut={}]", principal.getRole(), e.getStatusCode().value());
            return jsonError(HttpStatus.BAD_GATEWAY, "Le service assistant est indisponible");
        }
    }

    private String buildAssistantContext(SecurityConfig.AppPrincipal principal) {
        if ("MEMBER".equals(principal.getRole())) {
            Optional<Membre> membreOpt = membreService.getMembreById(principal.getMembreId());
            if (membreOpt.isEmpty()) {
                return "Utilisateur membre sans données associées.";
            }
            Membre membre = membreOpt.get();
            return "Contexte financier du membre connecté (données personnelles uniquement) :\n"
                    + "- État : " + membre.getEtat() + "\n"
                    + "- Épargne : " + membre.getEpargne() + "\n"
                    + "- Intérêts : " + membre.getInteret() + "\n"
                    + "- Dette : " + membre.getDette() + "\n"
                    + "- Dette inscription : " + membre.getDetteInscription() + "\n"
                    + "- Dette solidarité : " + membre.getDetteSolidarite() + "\n";
        }
        StringBuilder context = new StringBuilder("Contexte de la mutuelle pour un responsable en lecture :\n");
        try {
            ParametresGeneraux parametres = parametresGenerauxService.getParametres();
            context.append("- Montant inscription : ").append(parametres.getMontantInscription()).append("\n");
            context.append("- Montant solidarité : ").append(parametres.getMontantSolidarite()).append("\n");
            context.append("- Taux intérêt emprunts : ").append(parametres.getTauxInteretEmprunts()).append("\n");
            context.append("- Nombre de membres : ").append(membreService.getAllMembres().size()).append("\n");
        } catch (RuntimeException e) {
            context.append("- Paramètres généraux non disponibles\n");
        }
        exerciceService.getExerciceEnCours().ifPresent(exercice ->
                context.append("- Exercice en cours ouvert le : ").append(exercice.getDateOuverture()).append("\n"));
        return context.toString();
    }

    private SecurityConfig.AppPrincipal currentPrincipal() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof SecurityConfig.AppPrincipal principal) {
            return principal;
        }
        return null;
    }

    private String currentMembreId() {
        SecurityConfig.AppPrincipal principal = currentPrincipal();
        return principal != null ? principal.getMembreId() : null;
    }

    private ResponseEntity<String> jsonError(HttpStatus status, String message) {
        return ResponseEntity.status(status)
                .contentType(MediaType.APPLICATION_JSON)
                .body("{\"success\":false,\"message\":\"" + message + "\"}");
    }
}
