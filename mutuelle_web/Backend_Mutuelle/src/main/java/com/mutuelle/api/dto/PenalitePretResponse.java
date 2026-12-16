package com.mutuelle.api.dto;

import lombok.Builder;
import lombok.Value;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Value
@Builder
public class PenalitePretResponse {
    String id;
    String pretId;
    String membreId;
    BigDecimal montant;
    LocalDateTime dateApplication;
    LocalDateTime dateEligibilite;
    String sessionId;
    String motif;
}
