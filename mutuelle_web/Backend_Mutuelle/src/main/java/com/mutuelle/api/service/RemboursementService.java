package com.mutuelle.api.service;

import com.mutuelle.api.entity.Exercice;
import com.mutuelle.api.entity.Membre;
import com.mutuelle.api.entity.ParametresGeneraux;
import com.mutuelle.api.entity.Pret;
import com.mutuelle.api.entity.Remboursement;
import com.mutuelle.api.repository.MembreRepository;
import com.mutuelle.api.repository.ParametresGenerauxRepository;
import com.mutuelle.api.repository.PretRepository;
import com.mutuelle.api.repository.RemboursementRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@Transactional
public class RemboursementService {

    private static final Logger log = LoggerFactory.getLogger(RemboursementService.class);

    @Autowired
    private RemboursementRepository remboursementRepository;

    @Autowired
    private PretRepository pretRepository;

    @Autowired
    private MembreRepository membreRepository;

    @Autowired
    private ParametresGenerauxRepository parametresGenerauxRepository;

    @Autowired
    private ParametresGenerauxService parametresGenerauxService;

    @Autowired
    private SimulationClock simulationClock;

    @Autowired
    private ExerciceService exerciceService;

    /**
     * Journal des opérations (lot L16). Appelé à la validation d'un
     * remboursement et à l'application d'une pénalité, jamais à la demande.
     */
    @Autowired
    private JournalOperationService journal;

    public List<Pret> obtenirTousPrets() {
        return pretRepository.findAllByOrderByDatePretDesc();
    }

    public List<Remboursement> obtenirRemboursementsDuPret(String pretId) {
        return remboursementRepository.findByPretId(pretId);
    }

    public List<Remboursement> obtenirTousRemboursements() {
        return remboursementRepository.findAll();
    }

    public Remboursement demanderRemboursement(String pretId, BigDecimal montant) {
        Exercice exercice = exerciceService.requireExerciceEnCours();
        Pret pret = pretRepository.findById(pretId)
                .orElseThrow(() -> new IllegalArgumentException("L'emprunt avec l'id " + pretId + " n'existe pas"));

        if (!"non rembourse".equals(pret.getStatut())) {
            throw new IllegalStateException("L'emprunt est déjà remboursé");
        }

        if (montant == null || montant.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Le montant du remboursement doit être strictement positif");
        }

        Membre membre = pret.getMembre();
        BigDecimal detteMembre = membre.getDette() != null ? membre.getDette() : BigDecimal.ZERO;
        BigDecimal dejaEnAttente = remboursementRepository.sumMontantByPretIdAndStatut(pretId, "en_attente_tr");
        if (dejaEnAttente == null) {
            dejaEnAttente = BigDecimal.ZERO;
        }
        BigDecimal restePayable = detteMembre.subtract(dejaEnAttente);
        if (restePayable.compareTo(BigDecimal.ZERO) < 0) {
            restePayable = BigDecimal.ZERO;
        }

        if (montant.compareTo(restePayable) > 0) {
            throw new IllegalArgumentException(
                    "Le montant du remboursement (" + montant + ") dépasse le reste à rembourser disponible ("
                            + restePayable + "). Dette actuelle: " + detteMembre
                            + (dejaEnAttente.compareTo(BigDecimal.ZERO) > 0
                            ? ", déjà en attente de validation: " + dejaEnAttente
                            : ""));
        }

        Remboursement remboursement = Remboursement.builder()
                .id(UUID.randomUUID().toString())
                .pret(pret)
                .exercice(exercice)
                .montant(montant)
                .dateRemboursement(simulationClock.now())
                .statut("en_attente_tr")
                .build();

        Remboursement saved = remboursementRepository.save(remboursement);

        log.info("[NOTIFICATION - TRESORIER] Demande de remboursement créée pour l'emprunt {} (Membre: {}). Montant: {}",
                pretId, pret.getMembre().getCouriel(), montant);

        return saved;
    }

    public List<Remboursement> obtenirRemboursementsEnAttente() {
        return remboursementRepository.findByStatut("en_attente_tr");
    }

    public Remboursement validerRemboursement(String remboursementId) {
        exerciceService.requireExerciceEnCours();
        Remboursement remboursement = remboursementRepository.findById(remboursementId)
                .orElseThrow(() -> new IllegalArgumentException("Le remboursement avec l'id " + remboursementId + " n'existe pas"));

        if (!"en_attente_tr".equals(remboursement.getStatut())) {
            throw new IllegalStateException("Le remboursement n'est pas en attente de validation, statut actuel : " + remboursement.getStatut());
        }

        remboursement.setStatut("valide_tr");
        Remboursement saved = remboursementRepository.save(remboursement);

        Pret pret = remboursement.getPret();
        Membre membre = pret.getMembre();

        // 1. Mettre à jour la dette du membre (dette d'emprunt)
        BigDecimal detteActuelle = membre.getDette() != null ? membre.getDette() : BigDecimal.ZERO;
        BigDecimal nouvelleDette = detteActuelle.subtract(remboursement.getMontant());
        if (nouvelleDette.compareTo(BigDecimal.ZERO) < 0) {
            nouvelleDette = BigDecimal.ZERO;
        }
        membre.setDette(nouvelleDette);
        membreRepository.save(membre);

        // 2. Mettre à jour la caisse des épargnes globale
        ParametresGeneraux parametres = parametresGenerauxService.getParametres();
        BigDecimal caisseEpargnes = parametres.getCaisseEpargnes() != null ? parametres.getCaisseEpargnes() : BigDecimal.ZERO;
        parametres.setCaisseEpargnes(caisseEpargnes.add(remboursement.getMontant()));
        parametresGenerauxRepository.save(parametres);

        // 3. Diminuer le reste dû du prêt, puis mettre à jour son statut et sa date de remboursement
        BigDecimal resteDuPret = pret.getMontantARembourser() != null ? pret.getMontantARembourser() : BigDecimal.ZERO;
        BigDecimal nouveauReste = resteDuPret.subtract(remboursement.getMontant());
        if (nouveauReste.compareTo(BigDecimal.ZERO) < 0) {
            nouveauReste = BigDecimal.ZERO;
        }
        pret.setMontantARembourser(nouveauReste);
        pret.setDateRemboursement(remboursement.getDateRemboursement());
        if (nouveauReste.compareTo(BigDecimal.ZERO) == 0 || nouvelleDette.compareTo(BigDecimal.ZERO) == 0) {
            pret.setStatut("rembourse");
            log.info("[EMPRUNT - SOLDE] L'emprunt {} du membre {} a été entièrement remboursé.",
                    pret.getId(), membre.getCouriel());
        } else {
            pret.setStatut("non rembourse");
        }
        pretRepository.save(pret);

        journal.enregistrer(
                com.mutuelle.api.entity.TypeOperation.REMBOURSEMENT,
                remboursement.getMontant(),
                membre,
                remboursement.getExercice(),
                "remboursement",
                remboursement.getId(),
                "Remboursement validé de l'emprunt " + pret.getId());

        log.info("[NOTIFICATION - TRESORIER] Remboursement de {} validé pour le membre {}. Dette emprunt restante: {}. Caisse épargne mise à jour.",
                remboursement.getMontant(), membre.getCouriel(), membre.getDette());

        return saved;
    }

    public Remboursement refuserRemboursement(String remboursementId) {
        exerciceService.requireExerciceEnCours();
        Remboursement remboursement = remboursementRepository.findById(remboursementId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Le remboursement avec l'id " + remboursementId + " n'existe pas"));

        if (!"en_attente_tr".equals(remboursement.getStatut())) {
            throw new IllegalStateException(
                    "Le remboursement n'est pas en attente de validation, statut actuel : "
                            + remboursement.getStatut());
        }

        remboursement.setStatut("refuse_tr");
        Remboursement saved = remboursementRepository.save(remboursement);

        log.info("[NOTIFICATION - TRESORIER] Remboursement {} refusé (montant: {}, prêt: {}).",
                remboursementId, remboursement.getMontant(),
                remboursement.getPret() != null ? remboursement.getPret().getId() : null);

        return saved;
    }

    @Scheduled(cron = "0 0 0 * * ?") // Exécuté tous les jours à minuit
    public void verifierEcheancesEtNotifier() {
        verifierEcheancesEtNotifierDetail();
    }

    /**
     * Vérifie les prêts arrivés à échéance selon l'horloge applicative (réelle ou simulée).
     */
    public Map<String, Object> verifierEcheancesEtNotifierDetail() {
        List<Pret> prets = pretRepository.findAll();
        LocalDateTime now = simulationClock.now();
        List<Map<String, Object>> echus = new ArrayList<>();

        for (Pret pret : prets) {
            if ("non rembourse".equals(pret.getStatut()) &&
                    (pret.getDateEcheance().isBefore(now) || pret.getDateEcheance().isEqual(now))) {

                log.info("[NOTIFICATION - PRESIDENT] L'échéance du prêt {} de {} pour le membre {} est arrivée (horloge: {}).",
                        pret.getId(), pret.getMontant(), pret.getMembre().getCouriel(), now);
                log.info("[NOTIFICATION - SECRETAIRE_GENERAL] L'échéance du prêt {} de {} pour le membre {} est arrivée (horloge: {}).",
                        pret.getId(), pret.getMontant(), pret.getMembre().getCouriel(), now);
                log.info("[NOTIFICATION - MEMBRE] L'échéance de votre prêt {} de {} est arrivée (horloge: {}).",
                        pret.getId(), pret.getMontant(), now);

                Map<String, Object> item = new LinkedHashMap<>();
                item.put("pretId", pret.getId());
                item.put("montant", pret.getMontant());
                item.put("montantARembourser", pret.getMontantARembourser());
                item.put("dateEcheance", pret.getDateEcheance().toString());
                item.put("membre", pret.getMembre().getCouriel());
                item.put("detteMembre", pret.getMembre().getDette());
                item.put("epargneMembre", pret.getMembre().getEpargne());
                item.put("statut", pret.getStatut());
                echus.add(item);
            }
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("success", true);
        result.put("message", echus.isEmpty()
                ? "Aucun prêt échu à cette date."
                : echus.size() + " prêt(s) échu(s) — notifications envoyées.");
        result.put("dateActuelle", now.toString());
        result.put("horlogeSimulee", simulationClock.isSimulee());
        result.put("pretsEchus", echus);
        return result;
    }

    /** Intervalle entre deux pénalités de retard sur un même emprunt. */
    static final int MOIS_ENTRE_PENALITES = 3;

    /**
     * Nombre total de pénalités dues à la date {@code now} : une à l'échéance,
     * puis une de plus à chaque période complète de 3 mois, tant que l'emprunt n'est pas remboursé.
     */
    static int penalitesDues(Pret pret, LocalDateTime now) {
        if (pret.getDateEcheance() == null || now.isBefore(pret.getDateEcheance())) {
            return 0;
        }
        int dues = 1;
        while (!now.isBefore(pret.getDateEcheance().plusMonths((long) MOIS_ENTRE_PENALITES * dues))) {
            dues++;
        }
        return dues;
    }

    /** Date de la prochaine pénalité pour cet emprunt. */
    static LocalDateTime prochainePenalite(Pret pret) {
        int deja = pret.getPenalitesAppliquees() != null ? pret.getPenalitesAppliquees() : 0;
        return pret.getDateEcheance().plusMonths((long) MOIS_ENTRE_PENALITES * deja);
    }

    /**
     * Applique à un emprunt les pénalités dues et pas encore appliquées.
     * Chaque pénalité ajoute le montant paramétré au montant à rembourser et à la dette du membre.
     *
     * @return le nombre de pénalités ajoutées (0 si rien n'était dû)
     */
    int appliquerPenalitesDues(Pret pret, LocalDateTime now, Exercice exercice, BigDecimal montantPenalite) {
        if (!"non rembourse".equals(pret.getStatut())) {
            return 0;
        }
        int deja = pret.getPenalitesAppliquees() != null ? pret.getPenalitesAppliquees() : 0;
        int aAppliquer = penalitesDues(pret, now) - deja;
        if (aAppliquer <= 0 || montantPenalite.signum() <= 0) {
            return 0;
        }
        Membre membre = pret.getMembre();
        BigDecimal total = montantPenalite.multiply(BigDecimal.valueOf(aAppliquer));
        BigDecimal reste = pret.getMontantARembourser() != null ? pret.getMontantARembourser() : BigDecimal.ZERO;
        pret.setMontantARembourser(reste.add(total));
        pret.setPenalitesAppliquees(deja + aAppliquer);
        pret.setDateDernierePenalite(now);
        pretRepository.save(pret);

        BigDecimal dette = membre.getDette() != null ? membre.getDette() : BigDecimal.ZERO;
        membre.setDette(dette.add(total));
        membreRepository.save(membre);

        for (int k = deja + 1; k <= deja + aAppliquer; k++) {
            journal.enregistrer(
                    com.mutuelle.api.entity.TypeOperation.PENALITE,
                    montantPenalite,
                    membre,
                    exercice,
                    // Une référence par pénalité : le journal refuse les doublons (type, référence).
                    "pret-penalite-" + k,
                    pret.getId(),
                    "Pénalité de retard n°" + k + " (emprunt du "
                            + pret.getDatePret().format(java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy")) + ")");
        }
        log.info("[PENALITE] {} pénalité(s) ajoutée(s) à l'emprunt {} de {} (+{}).",
                aAppliquer, pret.getId(), membre.getCouriel(), total);
        return aAppliquer;
    }

    /**
     * Bouton « Appliquer la pénalité de retard » : applique les pénalités dues de cet emprunt.
     * Refuse avec un message clair si aucune n'est due.
     */
    public int appliquerPenalite(String pretId) {
        Exercice exercice = exerciceService.requireExerciceEnCours();
        Pret pret = pretRepository.findById(pretId)
                .orElseThrow(() -> new IllegalArgumentException("Cet emprunt n'existe pas."));
        if (!"non rembourse".equals(pret.getStatut())) {
            throw new IllegalStateException("Cet emprunt est déjà remboursé.");
        }
        LocalDateTime now = simulationClock.now();
        BigDecimal montant = montantPenalite();
        int ajoutees = appliquerPenalitesDues(pret, now, exercice, montant);
        if (ajoutees == 0) {
            throw new IllegalStateException("Aucune pénalité due pour le moment. Prochaine pénalité le "
                    + prochainePenalite(pret).toLocalDate().format(java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy"))
                    + ".");
        }
        return ajoutees;
    }

    /**
     * Applique automatiquement les pénalités dues sur tous les emprunts non remboursés.
     * Appelée au démarrage et chaque jour ; sans exercice en cours, ne fait rien.
     */
    public int appliquerPenalitesEchues() {
        java.util.Optional<Exercice> exercice = exerciceService.getExerciceEnCours();
        if (exercice.isEmpty()) {
            return 0;
        }
        LocalDateTime now = simulationClock.now();
        BigDecimal montant = montantPenalite();
        int total = 0;
        for (Pret pret : pretRepository.findAll()) {
            total += appliquerPenalitesDues(pret, now, exercice.get(), montant);
        }
        return total;
    }

    private BigDecimal montantPenalite() {
        BigDecimal m = parametresGenerauxService.getParametres().getMontantPenaliteRetard();
        return m != null ? m : BigDecimal.ZERO;
    }
}
