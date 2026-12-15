package com.mutuelle.api.controller;

import com.mutuelle.api.config.PolitiqueAcces;
import com.mutuelle.api.dto.ErreurResponse;
import com.mutuelle.api.dto.OperationResponse;
import com.mutuelle.api.entity.Operation;
import com.mutuelle.api.entity.SensOperation;
import com.mutuelle.api.entity.TypeOperation;
import com.mutuelle.api.service.JournalOperationService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Journal des opérations et historique — lot L16 (BF-20, BF-21, BF-22).
 *
 * <p>Routes du Contrat API API-02 §6.10. Le journal est la source unique de
 * l'historique affiché aux membres et aux responsables : une demande en
 * attente ou refusée n'y figure jamais.</p>
 *
 * <p>Politique d'accès déclarée :</p>
 * <ul>
 *   <li>{@code GET /api/operations} — Postes (SG, PR, TR)</li>
 *   <li>{@code GET /api/operations/membre/{membreId}} — Tous ; un membre
 *       n'accède qu'au sien</li>
 *   <li>{@code GET /api/operations/{id}} — Postes</li>
 * </ul>
 */
@RestController
@RequestMapping("/api/operations")
@CrossOrigin(origins = "*")
public class OperationController {

    @Autowired
    private JournalOperationService journal;

    @Autowired
    private PolitiqueAcces politiqueAcces;

    /**
     * Journal filtrable par type, sens, période, exercice et session.
     * Tout paramètre omis neutralise le critère correspondant.
     */
    @GetMapping
    public ResponseEntity<?> listerJournal(
            HttpServletRequest requete,
            @RequestParam(required = false) String type,
            @RequestParam(required = false) String sens,
            @RequestParam(required = false) String exerciceId,
            @RequestParam(required = false) String sessionId,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime debut,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime fin) {

        try {
            politiqueAcces.exiger(requete, PolitiqueAcces.POSTES, "GET /api/operations");

            TypeOperation typeFiltre = parserType(type);
            SensOperation sensFiltre = parserSens(sens);

            List<OperationResponse> ecritures = journal
                    .rechercher(typeFiltre, sensFiltre, vide(exerciceId), vide(sessionId), debut, fin)
                    .stream()
                    .map(OperationResponse::depuis)
                    .toList();

            return ResponseEntity.ok(ecritures);

        } catch (PolitiqueAcces.AccesRefuseException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(ErreurResponse.de("ROLE_INTERDIT", e.getMessage()));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(ErreurResponse.de("FILTRE_INVALIDE", e.getMessage()));
        }
    }

    /**
     * Historique d'un membre (BF-20, BF-22). Un journal vide est un résultat
     * légitime : la route renvoie une liste vide avec un code 200.
     */
    @GetMapping("/membre/{membreId}")
    public ResponseEntity<?> historiqueDuMembre(HttpServletRequest requete,
                                                @PathVariable String membreId) {
        try {
            politiqueAcces.exigerPerimetreMembre(requete, membreId, "GET /api/operations/membre/{id}");

            List<OperationResponse> ecritures = journal.historiqueDuMembre(membreId).stream()
                    .map(OperationResponse::depuis)
                    .toList();

            return ResponseEntity.ok(ecritures);

        } catch (PolitiqueAcces.AccesRefuseException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(ErreurResponse.de("ROLE_INTERDIT", e.getMessage()));
        }
    }

    /** Détail d'une écriture, avec ses écritures filles éventuelles. */
    @GetMapping("/{id}")
    public ResponseEntity<?> detail(HttpServletRequest requete, @PathVariable String id) {
        try {
            politiqueAcces.exiger(requete, PolitiqueAcces.POSTES, "GET /api/operations/{id}");

            Operation operation = journal.parId(id);
            if (operation == null) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(ErreurResponse.de("OPERATION_INTROUVABLE",
                                "Aucune écriture ne porte l'identifiant " + id + "."));
            }
            return ResponseEntity.ok(OperationResponse.depuis(operation));

        } catch (PolitiqueAcces.AccesRefuseException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(ErreurResponse.de("ROLE_INTERDIT", e.getMessage()));
        }
    }

    /** Écritures filles d'une écriture parente (règle métier 4.3.2). */
    @GetMapping("/{id}/ecritures-filles")
    public ResponseEntity<?> ecrituresFilles(HttpServletRequest requete, @PathVariable String id) {
        try {
            politiqueAcces.exiger(requete, PolitiqueAcces.POSTES,
                    "GET /api/operations/{id}/ecritures-filles");

            List<OperationResponse> filles = journal.ecrituresFilles(id).stream()
                    .map(OperationResponse::depuis)
                    .toList();
            return ResponseEntity.ok(filles);

        } catch (PolitiqueAcces.AccesRefuseException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(ErreurResponse.de("ROLE_INTERDIT", e.getMessage()));
        }
    }

    // ───────────────────────────────── Outils ────────────────────────────────

    private static String vide(String valeur) {
        return (valeur == null || valeur.isBlank()) ? null : valeur.trim();
    }

    private static TypeOperation parserType(String valeur) {
        if (vide(valeur) == null) {
            return null;
        }
        try {
            return TypeOperation.valueOf(valeur.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException(
                    "Type d'opération inconnu : " + valeur + ".");
        }
    }

    private static SensOperation parserSens(String valeur) {
        if (vide(valeur) == null) {
            return null;
        }
        try {
            return SensOperation.valueOf(valeur.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException(
                    "Sens inconnu : " + valeur + ". Valeurs acceptées : ENTREE, SORTIE.");
        }
    }
}
