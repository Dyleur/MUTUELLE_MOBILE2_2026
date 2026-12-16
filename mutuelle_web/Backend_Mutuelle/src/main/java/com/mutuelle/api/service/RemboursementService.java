package com.mutuelle.api.service;

import com.mutuelle.api.entity.Exercice;
import com.mutuelle.api.entity.Membre;
import com.mutuelle.api.entity.ParametresGeneraux;
import com.mutuelle.api.entity.Pret;
import com.mutuelle.api.entity.Remboursement;
import com.mutuelle.api.entity.PenalitePret;
import com.mutuelle.api.dto.PenalitePretResponse;
import com.mutuelle.api.dto.PretSoldeResponse;
import com.mutuelle.api.repository.MembreRepository;
import com.mutuelle.api.repository.ParametresGenerauxRepository;
import com.mutuelle.api.repository.PretRepository;
import com.mutuelle.api.repository.RemboursementRepository;
import com.mutuelle.api.repository.PenalitePretRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import jakarta.persistence.PersistenceContext;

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

    @PersistenceContext
    private EntityManager entityManager;

    private static final Logger log = LoggerFactory.getLogger(RemboursementService.class);

    @Autowired
    private RemboursementRepository remboursementRepository;

    @Autowired
    private PenalitePretRepository penalitePretRepository;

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

    @Autowired
    private ActiveSessionProvider activeSessionProvider;

    public List<Pret> obtenirTousPrets() {
        return pretRepository.findAllByOrderByDatePretDesc().stream().map(this::withOfficialBalance).toList();
    }

    public List<Pret> obtenirPretsDuMembre(String membreId) {
        return pretRepository.findByMembreIdOrderByDatePretDesc(membreId).stream().map(this::withOfficialBalance).toList();
    }

    private Pret withOfficialBalance(Pret pret) {
        BigDecimal validated = remboursementRepository.sumValidatedByPretId(pret.getId());
        BigDecimal remaining = montantDu(pret).subtract(validated);
        pret.setSoldeRestant(remaining.max(BigDecimal.ZERO));
        pret.setPenalites(penalitePretRepository.findByPretIdOrderByDateApplicationDesc(pret.getId()));
        return pret;
    }

    public List<Remboursement> obtenirRemboursementsDuPret(String pretId) {
        return remboursementRepository.findByPretId(pretId);
    }

    @Transactional(readOnly = true)
    public PretSoldeResponse obtenirSoldePret(String pretId) {
        Pret pret = pretRepository.findById(pretId)
                .orElseThrow(() -> new IllegalArgumentException("L'emprunt avec l'id " + pretId + " n'existe pas"));
        BigDecimal valide = remboursementRepository.sumValidatedByPretId(pretId);
        BigDecimal pending = remboursementRepository.sumPendingByPretId(pretId);
        BigDecimal montantDu = montantDu(pret);
        BigDecimal reste = montantDu.subtract(valide);
        if (reste.signum() < 0) {
            throw new IllegalStateException("Incohérence : les remboursements validés dépassent le montant dû du prêt.");
        }
        LocalDateTime dateEligibilite = dateReferencePenalite(pret).plusMonths(3);
        boolean penaliteAppliquee = penalitePretRepository.existsByPretId(pretId);
        boolean penaliteApplicable = "non rembourse".equals(pret.getStatut())
                && !penaliteAppliquee
                && !simulationClock.now().isBefore(dateEligibilite);
        return PretSoldeResponse.builder()
                .pretId(pretId)
                .montantInitial(pret.getMontant())
                .montantDu(montantDu)
                .montantInteretRetenu(pret.getMontantInteretRetenu() == null
                        ? BigDecimal.ZERO : pret.getMontantInteretRetenu())
                .totalRemboursementsValides(valide)
                .remboursementsEnAttente(pending)
                .resteDu(reste)
                .statut(pret.getStatut())
                .penaliteAppliquee(penaliteAppliquee)
                .penaliteApplicable(penaliteApplicable)
                .dateEligibilitePenalite(dateEligibilite)
                .montantPenalite(montantPenaliteConfigure(pret))
                .build();
    }

    @Transactional(readOnly = true)
    public PenalitePretResponse obtenirPenaliteDuPret(String pretId) {
        return penalitePretRepository.findByPretId(pretId).map(this::toPenaliteResponse).orElse(null);
    }

    public boolean membrePossedePret(String pretId, String membreId) {
        return pretRepository.findById(pretId).map(p -> p.getMembre().getId().equals(membreId))
                .orElse(false);
    }

    public List<Remboursement> obtenirTousRemboursements() {
        return remboursementRepository.findAll();
    }

    public Remboursement demanderRemboursement(String pretId, BigDecimal montant) {
        Exercice exercice = exerciceService.requireExerciceEnCours();
        Pret pret = pretRepository.findByIdForUpdate(pretId)
                .orElseThrow(() -> new IllegalArgumentException("L'emprunt avec l'id " + pretId + " n'existe pas"));

        if (!"non rembourse".equals(pret.getStatut())) {
            throw new IllegalStateException("L'emprunt est déjà remboursé");
        }

        if (montant == null || montant.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Le montant du remboursement doit être strictement positif");
        }

        BigDecimal remboursementsValides = remboursementRepository.sumValidatedByPretId(pretId);
        BigDecimal dejaEnAttente = remboursementRepository.sumPendingByPretId(pretId);
        BigDecimal soldePret = montantDu(pret).subtract(remboursementsValides);
        BigDecimal restePayable = soldePret.subtract(dejaEnAttente);

        if (montant.compareTo(restePayable) > 0) {
            throw new IllegalArgumentException(
                    "Le montant du remboursement (" + montant + ") dépasse le reste à rembourser disponible ("
                            + restePayable + "). Solde actuel de cet emprunt: " + soldePret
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
        Remboursement initial = remboursementRepository.findById(remboursementId)
                .orElseThrow(() -> new IllegalArgumentException("Le remboursement avec l'id " + remboursementId + " n'existe pas"));
        String pretId = initial.getPret().getId();
        Membre membre = membreRepository.findByIdForUpdate(initial.getPret().getMembre().getId())
                .orElseThrow(() -> new IllegalArgumentException("Le membre associé est introuvable."));
        entityManager.refresh(membre, LockModeType.PESSIMISTIC_WRITE);
        Pret pret = pretRepository.findByIdForUpdate(pretId)
                .orElseThrow(() -> new IllegalArgumentException("L'emprunt associé n'existe pas."));
        entityManager.refresh(pret, LockModeType.PESSIMISTIC_WRITE);
        Remboursement remboursement = remboursementRepository.findByIdForUpdate(remboursementId)
                .orElseThrow(() -> new IllegalArgumentException("Le remboursement n'existe pas."));
        entityManager.refresh(remboursement, LockModeType.PESSIMISTIC_WRITE);

        if (!"en_attente_tr".equals(remboursement.getStatut())) {
            throw new IllegalStateException("Le remboursement n'est pas en attente de validation, statut actuel : " + remboursement.getStatut());
        }

        BigDecimal remboursementsValidesAvant = remboursementRepository.sumValidatedByPretId(pretId);
        BigDecimal soldeAvant = montantDu(pret).subtract(remboursementsValidesAvant);
        if (remboursement.getMontant().compareTo(soldeAvant) > 0) {
            throw new IllegalStateException("Le remboursement dépasse le solde restant de cet emprunt.");
        }

        remboursement.setStatut("valide_tr");
        Remboursement saved = remboursementRepository.save(remboursement);

        // 1. Mettre à jour la dette du membre (dette d'emprunt)
        BigDecimal detteActuelle = membre.getDette() != null ? membre.getDette() : BigDecimal.ZERO;
        BigDecimal nouvelleDette = detteActuelle.subtract(remboursement.getMontant());
        if (nouvelleDette.compareTo(BigDecimal.ZERO) < 0) {
            nouvelleDette = BigDecimal.ZERO;
        }
        membre.setDette(nouvelleDette);
        membreRepository.save(membre);

        // 2. Mettre à jour la caisse des épargnes globale
        ParametresGeneraux parametres = parametresGenerauxRepository.findBySingletonGuardForUpdate((byte) 1)
                .orElseThrow(() -> new IllegalStateException("Les paramètres financiers ne sont pas initialisés."));
        BigDecimal caisseEpargnes = parametres.getCaisseEpargnes() != null ? parametres.getCaisseEpargnes() : BigDecimal.ZERO;
        parametres.setCaisseEpargnes(caisseEpargnes.add(remboursement.getMontant()));
        parametresGenerauxRepository.save(parametres);

        // Le statut du prêt est calculé exclusivement avec ses remboursements validés.
        BigDecimal nouveauSoldePret = soldeAvant.subtract(remboursement.getMontant());
        if (nouveauSoldePret.signum() < 0) {
            throw new IllegalStateException("Le solde du prêt ne peut pas devenir négatif.");
        }
        pret.setDateRemboursement(remboursement.getDateRemboursement());
        if (nouveauSoldePret.compareTo(BigDecimal.ZERO) == 0) {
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
        return refuserRemboursement(remboursementId, null);
    }

    public Remboursement refuserRemboursement(String remboursementId, String motif) {
        exerciceService.requireExerciceEnCours();
        Remboursement initial = remboursementRepository.findById(remboursementId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Le remboursement avec l'id " + remboursementId + " n'existe pas"));
        Pret pret = pretRepository.findByIdForUpdate(initial.getPret().getId())
                .orElseThrow(() -> new IllegalArgumentException("L'emprunt associé n'existe pas."));
        entityManager.refresh(pret, LockModeType.PESSIMISTIC_WRITE);
        Remboursement remboursement = remboursementRepository.findByIdForUpdate(remboursementId)
                .orElseThrow(() -> new IllegalArgumentException("Le remboursement n'existe pas."));
        entityManager.refresh(remboursement, LockModeType.PESSIMISTIC_WRITE);

        if (!"en_attente_tr".equals(remboursement.getStatut())) {
            throw new IllegalStateException(
                    "Le remboursement n'est pas en attente de validation, statut actuel : "
                            + remboursement.getStatut());
        }

        remboursement.setStatut("refuse_tr");
        remboursement.setMotifRefus(motif == null || motif.isBlank() ? null : motif.trim());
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

    public PenalitePretResponse appliquerPenalite(String pretId) {
        Exercice exercice = exerciceService.requireExerciceEnCours();
        Pret pret = pretRepository.findByIdForUpdate(pretId)
                .orElseThrow(() -> new IllegalArgumentException("L'emprunt avec l'id " + pretId + " n'existe pas"));
        entityManager.refresh(pret, LockModeType.PESSIMISTIC_WRITE);
        if (!"non rembourse".equals(pret.getStatut())) {
            throw new IllegalStateException("L'emprunt est déjà remboursé.");
        }
        if (!exercice.getId().equals(pret.getExercice().getId())) {
            throw new IllegalStateException("La pénalité ne peut être appliquée qu'à un emprunt de l'exercice en cours.");
        }
        if (penalitePretRepository.existsByPretId(pretId)) {
            throw new IllegalStateException("Une pénalité a déjà été appliquée à cet emprunt.");
        }

        LocalDateTime now = simulationClock.now();
        LocalDateTime dateReference = dateReferencePenalite(pret);
        LocalDateTime dateEligibilite = dateReference.plusMonths(3);
        if (now.isBefore(dateEligibilite)) {
            throw new IllegalStateException("La période de trois mois consécutifs sans remboursement n'est pas atteinte.");
        }

        ActiveSessionProvider.ActiveSessionReference session = activeSessionProvider.getActiveSession()
                .filter(candidate -> exercice.getId().equals(candidate.exerciceId()))
                .orElseThrow(() -> new IllegalStateException(
                        "Aucune session active correspondant à l'exercice du prêt n'est disponible."));
        ParametresGeneraux params = parametresGenerauxRepository.findBySingletonGuardForUpdate((byte) 1)
                .orElseThrow(() -> new IllegalStateException("Les paramètres financiers ne sont pas initialisés."));
        BigDecimal montantPenalite = montantPenaliteConfigure(pret);
        if (montantPenalite.signum() <= 0) {
            throw new IllegalStateException("Le montant de pénalité configuré doit être strictement positif.");
        }

        Membre membre = membreRepository.findByIdForUpdate(pret.getMembre().getId())
                .orElseThrow(() -> new IllegalArgumentException("Le membre associé est introuvable."));
        entityManager.refresh(membre, LockModeType.PESSIMISTIC_WRITE);
        BigDecimal epargne = membre.getEpargne() == null ? BigDecimal.ZERO : membre.getEpargne();
        BigDecimal caisseEpargnes = params.getCaisseEpargnes() == null
                ? BigDecimal.ZERO : params.getCaisseEpargnes();
        if (epargne.compareTo(montantPenalite) < 0) {
            throw new IllegalStateException("Épargne insuffisante pour prélever la pénalité de "
                    + montantPenalite + " FCFA.");
        }
        if (caisseEpargnes.compareTo(montantPenalite) < 0) {
            throw new IllegalStateException("La caisse d'épargne ne couvre pas la pénalité de "
                    + montantPenalite + " FCFA.");
        }

        membre.setEpargne(epargne.subtract(montantPenalite));
        membreRepository.save(membre);
        params.setCaisseEpargnes(caisseEpargnes.subtract(montantPenalite));
        parametresGenerauxRepository.save(params);

        PenalitePret penalite = PenalitePret.builder()
                .id(UUID.randomUUID().toString())
                .pret(pret)
                .exercice(exercice)
                .montant(montantPenalite)
                .dateApplication(now)
                .dateEligibilite(dateEligibilite)
                .sessionId(session.id())
                .motif("Trois mois consécutifs sans remboursement validé depuis le "
                        + dateReference.toLocalDate())
                .build();
        PenalitePret saved = penalitePretRepository.save(penalite);
        journal.enregistrer(com.mutuelle.api.entity.TypeOperation.PENALITE,
                montantPenalite, membre, exercice, session.id(), "pret-penalite", pretId, null,
                "Pénalité de retard appliquée sur l'emprunt " + pretId);
        log.info("[PENALITE] {} FCFA prélevés pour le prêt {}. Épargne membre : {}; caisse : {}.",
                montantPenalite, pretId, membre.getEpargne(), params.getCaisseEpargnes());
        return toPenaliteResponse(saved);
    }

    private BigDecimal montantDu(Pret pret) {
        BigDecimal montant = pret.getMontantARembourser() != null
                ? pret.getMontantARembourser() : pret.getMontant();
        return montant == null ? BigDecimal.ZERO : montant;
    }

    private LocalDateTime dateReferencePenalite(Pret pret) {
        return remboursementRepository.findByPretIdAndStatut(pret.getId(), "valide_tr").stream()
                .map(Remboursement::getDateRemboursement)
                .filter(java.util.Objects::nonNull)
                .max(LocalDateTime::compareTo)
                .orElse(pret.getDatePret());
    }

    private BigDecimal montantPenaliteConfigure(Pret pret) {
        ParametresGeneraux params = parametresGenerauxService.getParametres();
        BigDecimal fixe = params.getMontantPenaliteRetard() == null
                ? BigDecimal.ZERO : params.getMontantPenaliteRetard();
        BigDecimal taux = params.getTauxInteretEmprunts() == null
                ? BigDecimal.ZERO : params.getTauxInteretEmprunts();
        BigDecimal interetRetard = (pret.getMontant() == null ? BigDecimal.ZERO : pret.getMontant())
                .multiply(taux).setScale(2, java.math.RoundingMode.HALF_UP);
        return fixe.add(interetRetard).setScale(2, java.math.RoundingMode.HALF_UP);
    }

    private PenalitePretResponse toPenaliteResponse(PenalitePret penalite) {
        return PenalitePretResponse.builder()
                .id(penalite.getId())
                .pretId(penalite.getPret().getId())
                .membreId(penalite.getPret().getMembre().getId())
                .montant(penalite.getMontant())
                .dateApplication(penalite.getDateApplication())
                .dateEligibilite(penalite.getDateEligibilite())
                .sessionId(penalite.getSessionId())
                .motif(penalite.getMotif())
                .build();
    }
}
