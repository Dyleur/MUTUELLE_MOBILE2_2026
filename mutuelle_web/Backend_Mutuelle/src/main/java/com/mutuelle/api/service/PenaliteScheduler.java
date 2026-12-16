package com.mutuelle.api.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Application automatique des pénalités de retard sur les emprunts.
 *
 * <p>Exécutée au démarrage puis chaque jour à 6 h. Le calcul compte les périodes de 3 mois
 * écoulées depuis l'échéance : une exécution manquée (serveur en veille) est rattrapée
 * à la suivante, et une pénalité n'est jamais appliquée deux fois.</p>
 */
@Component
public class PenaliteScheduler {

    private static final Logger log = LoggerFactory.getLogger(PenaliteScheduler.class);

    private final RemboursementService remboursementService;

    public PenaliteScheduler(RemboursementService remboursementService) {
        this.remboursementService = remboursementService;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void auDemarrage() {
        executer("démarrage");
    }

    @Scheduled(cron = "0 0 6 * * *")
    public void chaqueJour() {
        executer("tâche quotidienne");
    }

    private void executer(String origine) {
        try {
            int n = remboursementService.appliquerPenalitesEchues();
            log.info("[PENALITE] Vérification ({}) : {} pénalité(s) appliquée(s).", origine, n);
        } catch (RuntimeException e) {
            log.error("[PENALITE] Vérification ({}) impossible : {}", origine, e.getMessage());
        }
    }
}
