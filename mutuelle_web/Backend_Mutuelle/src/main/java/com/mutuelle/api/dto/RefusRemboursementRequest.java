package com.mutuelle.api.dto;

import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RefusRemboursementRequest {
    @Size(max = 255, message = "Le motif de refus ne peut pas dépasser 255 caractères.")
    private String motif;
}
