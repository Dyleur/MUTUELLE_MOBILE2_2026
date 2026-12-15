package com.mutuelle.api.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ChangementCourielRequest {

    @NotBlank(message = "La nouvelle adresse courriel est obligatoire")
    @Email(message = "La nouvelle adresse courriel doit respecter le format valide")
    private String nouvelleCouriel;
}
