package com.mutuelle.api.controller;

import com.mutuelle.api.config.PolitiqueAcces;
import com.mutuelle.api.dto.BilanResponse;
import com.mutuelle.api.dto.ErreurResponse;
import com.mutuelle.api.service.BilanExportService;
import com.mutuelle.api.service.BilanService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * Bilans et export — lot L12 (besoin BF-14).
 *
 * <p>Routes du Contrat API API-02 §6.9. Les bilans sont calculés par le
 * serveur à partir du journal des opérations et des soldes persistés ; aucun
 * total n'est recomposé par le client.</p>
 *
 * <p>Politique d'accès déclarée : toutes ces routes sont ouvertes aux
 * <strong>Postes</strong> (SG, PR, TR) en lecture seule, et fermées au
 * Membre. Elles ne modifient aucune donnée.</p>
 */
@RestController
@RequestMapping("/api/bilan")
@CrossOrigin(origins = "*")
public class BilanController {

    @Autowired
    private BilanService bilanService;

    @Autowired
    private BilanExportService exportService;

    @Autowired
    private PolitiqueAcces politiqueAcces;

    /** Bilan global : caisses, trésor, dettes, prêts en cours, effectifs. */
    @GetMapping("/global")
    public ResponseEntity<?> bilanGlobal(HttpServletRequest requete) {
        try {
            politiqueAcces.exiger(requete, PolitiqueAcces.POSTES, "GET /api/bilan/global");
            return ResponseEntity.ok(bilanService.bilanGlobal());
        } catch (PolitiqueAcces.AccesRefuseException e) {
            return refus(e);
        }
    }

    /** Bilan d'un exercice : entrées, sorties, renflouement, résultat. */
    @GetMapping("/exercice/{id}")
    public ResponseEntity<?> bilanExercice(HttpServletRequest requete, @PathVariable String id) {
        try {
            politiqueAcces.exiger(requete, PolitiqueAcces.POSTES, "GET /api/bilan/exercice/{id}");
            return ResponseEntity.ok(bilanService.bilanExercice(id));
        } catch (PolitiqueAcces.AccesRefuseException e) {
            return refus(e);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(ErreurResponse.de("EXERCICE_INTROUVABLE", e.getMessage()));
        }
    }

    /** Bilan d'une session : agapè, aides, intérêts accumulés et redistribués. */
    @GetMapping("/session/{id}")
    public ResponseEntity<?> bilanSession(HttpServletRequest requete, @PathVariable String id) {
        try {
            politiqueAcces.exiger(requete, PolitiqueAcces.POSTES, "GET /api/bilan/session/{id}");
            return ResponseEntity.ok(bilanService.bilanSession(id));
        } catch (PolitiqueAcces.AccesRefuseException e) {
            return refus(e);
        }
    }

    /**
     * Export imprimable du bilan correspondant ; le fichier est produit par le
     * serveur.
     *
     * @param portee global, exercice ou session
     * @param id     identifiant de l'exercice ou de la session ; en portée
     *               globale, le segment est présent pour respecter la forme du
     *               chemin du contrat et n'est pas interprété
     */
    @GetMapping(value = "/{portee}/{id}/export", produces = "text/html;charset=UTF-8")
    public ResponseEntity<?> exporter(HttpServletRequest requete,
                                      @PathVariable String portee,
                                      @PathVariable String id) {
        try {
            politiqueAcces.exiger(requete, PolitiqueAcces.POSTES, "GET /api/bilan/{portee}/{id}/export");

            BilanResponse bilan = bilanService.bilanParPortee(portee, id);
            String document = exportService.produire(bilan);

            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_TYPE, BilanExportService.TYPE_MIME)
                    .header(HttpHeaders.CONTENT_DISPOSITION,
                            "attachment; filename=\"" + exportService.nomFichier(bilan) + "\"")
                    .body(document);

        } catch (PolitiqueAcces.AccesRefuseException e) {
            return refus(e);
        } catch (IllegalArgumentException e) {
            // Portée inconnue : entrée invalide. Exercice inconnu : ressource absente.
            boolean porteeInconnue = e.getMessage() != null && e.getMessage().startsWith("Portée");
            HttpStatus statut = porteeInconnue ? HttpStatus.BAD_REQUEST : HttpStatus.NOT_FOUND;
            String code = porteeInconnue ? "PORTEE_INVALIDE" : "BILAN_INTROUVABLE";
            return ResponseEntity.status(statut).body(ErreurResponse.de(code, e.getMessage()));
        }
    }

    private ResponseEntity<ErreurResponse> refus(PolitiqueAcces.AccesRefuseException e) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(ErreurResponse.de("ROLE_INTERDIT", e.getMessage()));
    }
}
