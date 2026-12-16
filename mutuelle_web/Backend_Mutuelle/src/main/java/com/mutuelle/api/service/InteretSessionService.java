package com.mutuelle.api.service;

import com.mutuelle.api.entity.*;
import com.mutuelle.api.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;

/** Called by the Sessions module inside its existing close transaction. */
@Service
public class InteretSessionService {
    @Autowired(required = false)
    private SessionClosureVerifier closureVerifier;
    private final PretRepository pretRepository;
    private final MembreRepository membreRepository;
    private final DistributionInteretsSessionRepository distributionRepository;
    private final ParametresGenerauxRepository parametersRepository;
    private final ExerciceRepository exerciceRepository;
    private final JournalOperationService journal;

    public InteretSessionService(PretRepository pretRepository, MembreRepository membreRepository,
            DistributionInteretsSessionRepository distributionRepository,
            ParametresGenerauxRepository parametersRepository, ExerciceRepository exerciceRepository,
            JournalOperationService journal) {
        this.pretRepository = pretRepository;
        this.membreRepository = membreRepository;
        this.distributionRepository = distributionRepository;
        this.parametersRepository = parametersRepository;
        this.exerciceRepository = exerciceRepository;
        this.journal = journal;
    }

    @Transactional
    public DistributionInteretsSession redistribuerACloture(String sessionId, String exerciceId,
            Map<String, BigDecimal> eligibleSavings) {
        if (closureVerifier == null || !closureVerifier.isClosingInCurrentTransaction(sessionId, exerciceId)) {
            throw new IllegalStateException("La clôture transactionnelle officielle de la session n'est pas confirmée.");
        }
        if (distributionRepository.existsBySessionId(sessionId)) {
            throw new IllegalStateException("Les intérêts de cette session ont déjà été distribués.");
        }
        var loans = pretRepository.findUndistributedBySession(sessionId);
        BigDecimal pool = loans.stream().map(Pret::getMontantInteretRetenu)
                .filter(v -> v != null).reduce(BigDecimal.ZERO, BigDecimal::add);
        Map<String, BigDecimal> savings = eligibleSavings == null ? Map.of() : eligibleSavings;
        BigDecimal totalSavings = savings.values().stream().map(InteretSessionService::safe)
                .filter(v -> v.signum() > 0).reduce(BigDecimal.ZERO, BigDecimal::add);
        LocalDateTime now = LocalDateTime.now();
        Exercice exercice = exerciceRepository.findById(exerciceId)
                .orElseThrow(() -> new IllegalArgumentException("L'exercice associé à la clôture est introuvable."));
        DistributionInteretsSession distribution = DistributionInteretsSession.builder()
                .id(UUID.randomUUID().toString()).sessionId(sessionId).totalDistribue(BigDecimal.ZERO.setScale(2))
                .exercice(exercice).reliquatCaisse(pool.setScale(2, RoundingMode.DOWN))
                .dateDistribution(now).build();
        BigDecimal distributed = BigDecimal.ZERO.setScale(2);
        if (pool.signum() > 0 && totalSavings.signum() > 0) {
            for (var entry : savings.entrySet()) {
                BigDecimal memberSavings = safe(entry.getValue());
                if (memberSavings.signum() <= 0) continue;
                BigDecimal share = pool.multiply(memberSavings).divide(totalSavings, 2, RoundingMode.DOWN);
                if (share.signum() == 0) continue;
                Membre member = membreRepository.findByIdForUpdate(entry.getKey())
                        .orElseThrow(() -> new IllegalArgumentException("Membre admissible introuvable."));
                member.setInteret(safe(member.getInteret()).add(share));
                distribution.getParts().add(PartInteretsSession.builder().id(UUID.randomUUID().toString())
                        .distribution(distribution).membre(member).montant(share).build());
                distributed = distributed.add(share);
            }
        }
        ParametresGeneraux parameters = parametersRepository.findBySingletonGuardForUpdate((byte) 1)
                .orElseThrow(() -> new IllegalStateException("Les paramètres financiers ne sont pas initialisés."));
        BigDecimal cash = safe(parameters.getCaisseEpargnes());
        if (cash.compareTo(distributed) < 0) throw new IllegalStateException("La caisse commune ne couvre pas la distribution.");
        parameters.setCaisseEpargnes(cash.subtract(distributed));
        distribution.setTotalDistribue(distributed);
        distribution.setReliquatCaisse(pool.subtract(distributed).setScale(2, RoundingMode.DOWN));
        DistributionInteretsSession saved = distributionRepository.save(distribution);
        var loanIds = loans.stream().map(Pret::getId).toList();
        if (!loanIds.isEmpty()) pretRepository.markDistributed(loanIds, now);
        if (distributed.signum() > 0) {
            journal.enregistrer(TypeOperation.INTERET, SensOperation.SORTIE, distributed, null,
                    exercice, sessionId, "distribution-interet", saved.getId(), null,
                    "Distribution des intérêts de la session " + sessionId);
        }
        return saved;
    }

    private static BigDecimal safe(BigDecimal value) { return value == null ? BigDecimal.ZERO : value; }
}
