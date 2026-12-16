package com.mutuelle.api.dto;

import lombok.Builder;
import lombok.Value;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Value
@Builder
public class PretSoldeResponse {
    String pretId;
    BigDecimal montantInitial;
    BigDecimal montantDu;
    BigDecimal montantInteretRetenu;
    BigDecimal totalRemboursementsValides;
    BigDecimal remboursementsEnAttente;
    BigDecimal resteDu;
    String statut;
    boolean penaliteAppliquee;
    boolean penaliteApplicable;
    LocalDateTime dateEligibilitePenalite;
    BigDecimal montantPenalite;
}
