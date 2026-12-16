package com.mutuelle.api.config;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.util.Optional;
import java.util.Set;

/**
 * Politique d'accès déclarée des routes des lots L12 et L16.
 *
 * <p>Le Contrat API API-02 §2.6 exige que chaque route porte explicitement ses
 * rôles autorisés : « une route sans politique d'accès déclarée est considérée
 * comme non conforme, même si elle fonctionne ».</p>
 *
 * <p>L'identité provient du principal créé par la vérification JWT dans
 * {@link SecurityConfig}; une requête sans identité ou avec un rôle inconnu
 * est refusée.</p>
 */
@Component
public class PolitiqueAcces {

    /** Acteurs du rapport de référence, repris par le contrat API. */
    public enum Role {
        /** Secrétaire Générale : seul acteur disposant de droits d'écriture. */
        SG,
        /** Président : lecture seule. */
        PR,
        /** Trésorier : lecture seule. */
        TR,
        /** Membre : son espace personnel. */
        MB
    }

    /** Les trois rôles administratifs réunis (mention « Postes » du contrat). */
    public static final Set<Role> POSTES = Set.of(Role.SG, Role.PR, Role.TR);

    /** Tout utilisateur authentifié, membre compris (mention « Tous »). */
    public static final Set<Role> TOUS = Set.of(Role.SG, Role.PR, Role.TR, Role.MB);

    /** Identité résolue pour la requête courante. */
    public record Identite(Role role, String membreId) {
    }

    /**
     * Identité portée par le principal JWT de la requête.
     */
    public Optional<Identite> identiteCourante(HttpServletRequest requete) {
        if (requete == null) {
            return Optional.empty();
        }
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()
                || !(authentication.getPrincipal() instanceof SecurityConfig.AppPrincipal principal)) {
            return Optional.empty();
        }
        Role role = switch (principal.getRole()) {
            case "SECRETAIRE_GENERAL" -> Role.SG;
            case "PRESIDENT" -> Role.PR;
            case "TRESORIER" -> Role.TR;
            case "MEMBER" -> Role.MB;
            default -> throw new AccesRefuseException("Votre rôle ne permet pas cette action.");
        };
        return Optional.of(new Identite(role, principal.getMembreId()));
    }

    /**
     * Vérifie que l'appelant fait partie des rôles autorisés.
     *
     * @throws AccesRefuseException si l'identité est connue et interdite (403)
     */
    public void exiger(HttpServletRequest requete, Set<Role> rolesAutorises, String operation) {
        Optional<Identite> identite = identiteCourante(requete);
        if (identite.isEmpty()) {
            throw new AccesRefuseException("Une authentification est requise pour cette action.");
        }
        Role role = identite.get().role();
        if (!rolesAutorises.contains(role)) {
            throw new AccesRefuseException(
                    "Votre rôle (" + role + ") ne permet pas cette action.");
        }
    }

    /**
     * Vérifie qu'un membre ne consulte que son propre espace.
     *
     * @throws AccesRefuseException si un membre demande les données d'un autre
     */
    public void exigerPerimetreMembre(HttpServletRequest requete, String membreIdDemande, String operation) {
        Optional<Identite> identite = identiteCourante(requete);
        if (identite.isEmpty()) {
            throw new AccesRefuseException("Une authentification est requise pour cette action.");
        }
        Identite courante = identite.get();
        if (courante.role() == Role.MB
                && membreIdDemande != null
                && !membreIdDemande.equals(courante.membreId())) {
            throw new AccesRefuseException("Un membre n'accède qu'à son propre espace.");
        }
    }

    /** Rôle valide mais action non autorisée par la matrice : code HTTP 403. */
    public static class AccesRefuseException extends RuntimeException {
        public AccesRefuseException(String message) {
            super(message);
        }
    }
}
