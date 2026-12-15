package com.mutuelle.api.controller;

import com.mutuelle.api.config.PolitiqueAcces;
import com.mutuelle.api.dto.DettesResponse;
import com.mutuelle.api.dto.ErreurResponse;
import com.mutuelle.api.service.DettesMembreService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * Vue consolidée des trois dettes d'un membre — besoin BF-21.
 *
 * <p>Route {@code GET /api/membres/{id}/dettes} du Contrat API API-02 §6.2,
 * rôles « Tous », un membre n'accédant qu'à sa propre fiche.</p>
 *
 * <p><strong>Frontière de lot.</strong> Le chemin appartient au domaine
 * « Membres et profil », dont le responsable serveur est Ketcha Joel (lots L2
 * et L3), mais le besoin BF-21 est porté par le lot L16. La route est donc
 * livrée ici dans un contrôleur distinct de {@code MembreController}, afin de
 * ne créer aucun conflit de fusion sur le fichier du domaine. Le point est
 * soumis au chef de groupe dans la demande de fusion.</p>
 */
@RestController
@RequestMapping("/api/membres")
@CrossOrigin(origins = "*")
public class DettesMembreController {

    @Autowired
    private DettesMembreService dettesMembreService;

    @Autowired
    private PolitiqueAcces politiqueAcces;

    @GetMapping("/{id}/dettes")
    public ResponseEntity<?> dettes(HttpServletRequest requete, @PathVariable String id) {
        try {
            politiqueAcces.exigerPerimetreMembre(requete, id, "GET /api/membres/{id}/dettes");

            DettesResponse dettes = dettesMembreService.dettesDuMembre(id);
            return ResponseEntity.ok(dettes);

        } catch (PolitiqueAcces.AccesRefuseException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(ErreurResponse.de("ROLE_INTERDIT", e.getMessage()));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(ErreurResponse.de("MEMBRE_INTROUVABLE", e.getMessage()));
        }
    }
}
