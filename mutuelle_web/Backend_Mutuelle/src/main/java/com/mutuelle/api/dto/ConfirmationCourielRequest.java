package com.mutuelle.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ConfirmationCourielRequest {

    @NotBlank(message = "Le code de confirmation est obligatoire")
    @Pattern(regexp = "^\\d{6}$", message = "Le code de confirmation doit contenir 6 chiffres")
    private String code;
}
