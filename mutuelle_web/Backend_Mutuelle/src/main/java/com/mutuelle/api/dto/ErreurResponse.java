package com.mutuelle.api.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Format d'erreur unique imposé par le Contrat API API-02 §5.
 *
 * <p>Appliqué aux routes des lots L12 et L16. Les contrôleurs antérieurs
 * conservent leur enveloppe {@code LoginResponse} tant que leur lot n'a pas
 * été repris : aucun comportement existant n'est modifié ici.</p>
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ErreurResponse {

    /** Identifiant stable, en majuscules, indépendant de la langue. */
    private String code;

    /** Phrase destinée à l'utilisateur, en français, sans détail technique. */
    private String message;

    /** Champs en faute, pour les erreurs de validation. */
    private List<String> details;

    private LocalDateTime horodatage;

    public static ErreurResponse de(String code, String message) {
        return ErreurResponse.builder()
                .code(code)
                .message(message)
                .horodatage(LocalDateTime.now())
                .build();
    }

    public static ErreurResponse de(String code, String message, List<String> details) {
        return ErreurResponse.builder()
                .code(code)
                .message(message)
                .details(details)
                .horodatage(LocalDateTime.now())
                .build();
    }
}
