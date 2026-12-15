package com.mutuelle.api.config;

import jakarta.servlet.http.HttpServletRequest;
import lombok.extern.slf4j.Slf4j;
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
 * <p><strong>Limite connue et assumée.</strong> Le mécanisme d'identité
 * (jeton signé, en-tête {@code Authorization: Bearer}) relève du lot L1
 * (Fopa Milène) et n'est pas encore livré : {@link SecurityConfig} est en
 * {@code permitAll} et la connexion ne renvoie aucune preuve d'identité. Ce
 * composant est le point de raccordement prévu pour ce lot :</p>
 * <ul>
 *   <li>il déclare, par route, les rôles autorisés (voir les contrôleurs) ;</li>
 *   <li>il applique la matrice dès qu'une identité est présente dans la requête ;</li>
 *   <li>en l'absence totale d'identité, il laisse passer l'appel et le
 *       journalise, pour ne pas rendre l'application inutilisable avant la
 *       livraison du lot L1.</li>
 * </ul>
 *
 * <p>Quand L1 livrera la vérification du jeton, seule la méthode
 * {@link #identiteCourante(HttpServletRequest)} est à remplacer : les
 * contrôleurs et leurs déclarations de rôles restent inchangés.</p>
 */
@Component
@Slf4j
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
     * Identité portée par la requête.
     *
     * <p>Implémentation provisoire : aucune preuve d'identité n'étant encore
     * transportée, la méthode renvoie {@link Optional#empty()}. Elle sera
     * remplacée par la lecture du jeton signé du lot L1.</p>
     */
    public Optional<Identite> identiteCourante(HttpServletRequest requete) {
        if (requete == null) {
            return Optional.empty();
        }
        String entete = requete.getHeader("Authorization");
        if (entete == null || entete.isBlank()) {
            return Optional.empty();
        }
        // Le décodage du jeton signé est livré par le lot L1. Tant qu'il n'est
        // pas disponible, un en-tête présent n'est pas interprété : aucune
        // identité n'est devinée à partir d'une valeur non vérifiée.
        return Optional.empty();
    }

    /**
     * Vérifie que l'appelant fait partie des rôles autorisés.
     *
     * @throws AccesRefuseException si l'identité est connue et interdite (403)
     */
    public void exiger(HttpServletRequest requete, Set<Role> rolesAutorises, String operation) {
        Optional<Identite> identite = identiteCourante(requete);
        if (identite.isEmpty()) {
            log.debug("[ACCES] {} appelée sans preuve d'identité : contrôle de rôle différé au lot L1 "
                    + "(rôles déclarés : {}).", operation, rolesAutorises);
            return;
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
            log.debug("[ACCES] {} appelée sans preuve d'identité : périmètre membre non vérifiable "
                    + "avant la livraison du lot L1.", operation);
            return;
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
