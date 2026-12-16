package com.mutuelle.api.controller;

import com.mutuelle.api.config.SecurityConfig;
import com.mutuelle.api.dto.DemandeInscriptionRequest;
import com.mutuelle.api.dto.DemandeSolidariteRequest;
import com.mutuelle.api.dto.DemandeEpargneRequest;
import com.mutuelle.api.dto.LoginResponse;
import com.mutuelle.api.entity.RaisonVersement;
import com.mutuelle.api.entity.Versement;
import com.mutuelle.api.service.VersementService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.List;

@RestController
@RequestMapping("/api/versements")
@CrossOrigin(origins = "*")
public class VersementController {

    @Autowired
    private VersementService versementService;

    @PostMapping("/inscription")
    public ResponseEntity<?> demanderInscription(@Valid @RequestBody DemandeInscriptionRequest request) {
        if (!peutAgirPourMembre(request.getMembreId())) return ResponseEntity.status(403).build();
        try {
            Versement versement = versementService.demanderInscription(request.getMembreId(), request.getMontant());
            return ResponseEntity.status(HttpStatus.CREATED).body(versement);
        } catch (IllegalArgumentException | IllegalStateException e) {
            return ResponseEntity.badRequest().body(LoginResponse.builder()
                    .success(false)
                    .message(e.getMessage())
                    .build());
        }
    }

    @PostMapping("/solidarite")
    public ResponseEntity<?> demanderSolidarite(@Valid @RequestBody DemandeSolidariteRequest request) {
        if (!peutAgirPourMembre(request.getMembreId())) return ResponseEntity.status(403).build();
        try {
            Versement versement = versementService.demanderSolidarite(request.getMembreId(), request.getMontant());
            return ResponseEntity.status(HttpStatus.CREATED).body(versement);
        } catch (IllegalArgumentException | IllegalStateException e) {
            return ResponseEntity.badRequest().body(LoginResponse.builder()
                    .success(false)
                    .message(e.getMessage())
                    .build());
        }
    }

    @PostMapping("/epargne")
    public ResponseEntity<?> demanderEpargne(@Valid @RequestBody DemandeEpargneRequest request) {
        if (!peutAgirPourMembre(request.getMembreId())) return ResponseEntity.status(403).build();
        try {
            Versement versement = versementService.demanderEpargne(request.getMembreId(), request.getMontant());
            return ResponseEntity.status(HttpStatus.CREATED).body(versement);
        } catch (IllegalArgumentException | IllegalStateException e) {
            return ResponseEntity.badRequest().body(LoginResponse.builder()
                    .success(false)
                    .message(e.getMessage())
                    .build());
        }
    }

    @GetMapping
    public ResponseEntity<List<Versement>> obtenirTousVersements(
            @RequestParam(required = false) String raison) {
        if (raison != null && !raison.isBlank()) {
            try {
                return ResponseEntity.ok(
                        versementService.obtenirVersementsParRaison(parseRaison(raison)));
            } catch (IllegalArgumentException e) {
                return ResponseEntity.badRequest().build();
            }
        }
        return ResponseEntity.ok(versementService.obtenirTousVersements());
    }

    @GetMapping("/membre/{membreId}")
    public ResponseEntity<List<Versement>> obtenirVersementsDuMembre(
            @PathVariable String membreId,
            @RequestParam(required = false) String raison) {
        if (!peutLireMembre(membreId)) return ResponseEntity.status(403).build();
        if (raison != null && !raison.isBlank()) {
            try {
                return ResponseEntity.ok(
                        versementService.obtenirVersementsDuMembreParRaison(membreId, parseRaison(raison)));
            } catch (IllegalArgumentException e) {
                return ResponseEntity.badRequest().build();
            }
        }
        return ResponseEntity.ok(versementService.obtenirVersementsDuMembre(membreId));
    }

    @GetMapping("/en-attente")
    public ResponseEntity<List<Versement>> obtenirVersementsEnAttente() {
        return ResponseEntity.ok(versementService.obtenirVersementsEnAttente());
    }

    @PostMapping("/{id}/accepter")
    public ResponseEntity<?> accepterVersement(@PathVariable String id) {
        try {
            Versement versement = versementService.accepterVersement(id);
            return ResponseEntity.ok(versement);
        } catch (IllegalArgumentException | IllegalStateException e) {
            return ResponseEntity.badRequest().body(LoginResponse.builder()
                    .success(false)
                    .message(e.getMessage())
                    .build());
        }
    }

    @PostMapping("/{id}/refuser")
    public ResponseEntity<?> refuserVersement(@PathVariable String id) {
        try {
            Versement versement = versementService.refuserVersement(id);
            return ResponseEntity.ok(versement);
        } catch (IllegalArgumentException | IllegalStateException e) {
            return ResponseEntity.badRequest().body(LoginResponse.builder()
                    .success(false)
                    .message(e.getMessage())
                    .build());
        }
    }

    private static RaisonVersement parseRaison(String raison) {
        return RaisonVersement.valueOf(raison.trim().toLowerCase());
    }

    private boolean peutLireMembre(String membreId) {
        SecurityConfig.AppPrincipal principal = currentPrincipal();
        if (principal == null) return false;
        if ("MEMBER".equals(principal.getRole())) {
            return membreId.equals(principal.getMembreId());
        }
        return List.of("SECRETAIRE_GENERAL", "PRESIDENT", "TRESORIER", "COMMISSAIRE_AUX_COMPTES")
                .contains(principal.getRole());
    }

    private boolean peutAgirPourMembre(String membreId) {
        SecurityConfig.AppPrincipal principal = currentPrincipal();
        return principal != null && ("SECRETAIRE_GENERAL".equals(principal.getRole())
                || ("MEMBER".equals(principal.getRole()) && membreId != null
                        && membreId.equals(principal.getMembreId())));
    }

    private SecurityConfig.AppPrincipal currentPrincipal() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof SecurityConfig.AppPrincipal principal) {
            return principal;
        }
        return null;
    }
}
