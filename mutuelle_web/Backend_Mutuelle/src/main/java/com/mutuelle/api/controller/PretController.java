package com.mutuelle.api.controller;

import com.mutuelle.api.config.SecurityConfig;
import com.mutuelle.api.dto.LoginResponse;
import com.mutuelle.api.dto.PenalitePretResponse;
import com.mutuelle.api.dto.PretSoldeResponse;
import com.mutuelle.api.entity.Pret;
import com.mutuelle.api.entity.Remboursement;
import com.mutuelle.api.service.RemboursementService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

@RestController
@RequestMapping("/api/prets")
@CrossOrigin(origins = "*")
public class PretController {

    @Autowired
    private RemboursementService remboursementService;

    @GetMapping
    public ResponseEntity<List<Pret>> obtenirTousPrets() {
        if (!isAdminReader()) return ResponseEntity.status(403).build();
        return ResponseEntity.ok(remboursementService.obtenirTousPrets());
    }

    @GetMapping("/{id}/remboursements")
    public ResponseEntity<List<Remboursement>> obtenirRemboursementsDuPret(@PathVariable String id) {
        if (!isAdminReader() && !isOwnLoan(id)) return ResponseEntity.status(403).build();
        return ResponseEntity.ok(remboursementService.obtenirRemboursementsDuPret(id));
    }

    @GetMapping("/{id}/solde")
    public ResponseEntity<PretSoldeResponse> obtenirSoldePret(@PathVariable String id) {
        if (!isAdminReader() && !isOwnLoan(id)) return ResponseEntity.status(403).build();
        return ResponseEntity.ok(remboursementService.obtenirSoldePret(id));
    }

    @GetMapping("/{id}/penalite")
    public ResponseEntity<PenalitePretResponse> obtenirPenalite(@PathVariable String id) {
        if (!isAdminReader() && !isOwnLoan(id)) return ResponseEntity.status(403).build();
        return ResponseEntity.ofNullable(remboursementService.obtenirPenaliteDuPret(id));
    }

    @PostMapping("/verifier-echeances")
    public ResponseEntity<?> verifierEcheances() {
        try {
            var result = remboursementService.verifierEcheancesEtNotifierDetail();
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(LoginResponse.builder()
                    .success(false)
                    .message(e.getMessage())
                    .build());
        }
    }

    @PostMapping("/{id}/appliquer-penalite")
    public ResponseEntity<?> appliquerPenalite(@PathVariable String id) {
        try {
            return ResponseEntity.ok(remboursementService.appliquerPenalite(id));
        } catch (IllegalArgumentException | IllegalStateException e) {
            return ResponseEntity.badRequest().body(LoginResponse.builder()
                    .success(false)
                    .message(e.getMessage())
                    .build());
        }
    }

    private boolean isAdminReader() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication != null && authentication.getAuthorities().stream().anyMatch(a ->
                List.of("ROLE_SECRETAIRE_GENERAL", "ROLE_PRESIDENT", "ROLE_TRESORIER", "ROLE_COMMISSAIRE_AUX_COMPTES")
                        .contains(a.getAuthority()));
    }

    private boolean isOwnLoan(String pretId) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof SecurityConfig.AppPrincipal principal)
                || !"MEMBER".equals(principal.getRole())) {
            return false;
        }
        return remboursementService.membrePossedePret(pretId, principal.getMembreId());
    }
}
