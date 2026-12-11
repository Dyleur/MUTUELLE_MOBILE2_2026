/**
 * Rôles des comptes « Responsable » du backend web réel.
 *
 * Source de vérité : la table `postes` (IntitulePoste) et le rapport
 * `output_15.pdf` (§1.1.3) :
 *   - SECRETAIRE_GENERAL : seul rôle en écriture, CRUD complet ;
 *   - PRESIDENT, TRESORIER : lecture seule ;
 *   - COMMISSAIRE_AUX_COMPTES : rôle d'audit, lecture seule.
 *
 * Ces règles restent côté interface : le backend réel n'applique aucun
 * contrôle d'accès serveur (SecurityConfig en permitAll, aucun JWT/RBAC).
 */
import type { User } from "../types/user.types";

export const ROLE = {
  SECRETAIRE_GENERAL: "SECRETAIRE_GENERAL",
  PRESIDENT: "PRESIDENT",
  TRESORIER: "TRESORIER",
  COMMISSAIRE_AUX_COMPTES: "COMMISSAIRE_AUX_COMPTES",
  SUPER_ADMIN: "SUPER_ADMIN",
  ADMINISTRATEUR: "ADMINISTRATEUR",
  MEMBRE: "MEMBRE",
} as const;

export type AdminRole = (typeof ROLE)[keyof typeof ROLE];

/**
 * Récupère le rôle effectif affiché dans les écrans administrateur.
 * Priorité : profil admin du contexte -> rôle de l'utilisateur -> fallback.
 */
export const getAdminRole = (
  user?: User | null,
  adminProfile?: { role?: string; intitule?: string } | null
): string => {
  return (
    adminProfile?.role ||
    adminProfile?.intitule ||
    user?.role ||
    (user?.is_administrateur ? ROLE.ADMINISTRATEUR : ROLE.MEMBRE)
  );
};

/** Seul le secrétariat général (et l'ancien super admin) peut écrire. */
export const canAdminWrite = (role?: string | null): boolean =>
  role === ROLE.SECRETAIRE_GENERAL || role === ROLE.SUPER_ADMIN;

export const isAdminReadOnly = (role?: string | null): boolean =>
  !canAdminWrite(role);

export const getRoleLabel = (role?: string | null): string => {
  switch (role) {
    case ROLE.SECRETAIRE_GENERAL:
      return "Secrétaire général";
    case ROLE.PRESIDENT:
      return "Président";
    case ROLE.TRESORIER:
      return "Trésorier";
    case ROLE.COMMISSAIRE_AUX_COMPTES:
      return "Commissaire aux comptes";
    case ROLE.SUPER_ADMIN:
      return "Super administrateur";
    case ROLE.ADMINISTRATEUR:
      return "Responsable";
    default:
      return "Membre";
  }
};

export const isPresident = (role?: string | null): boolean =>
  role === ROLE.PRESIDENT || role === ROLE.SUPER_ADMIN;

export const isTresorier = (role?: string | null): boolean =>
  role === ROLE.TRESORIER;

export const isSecretaireGeneral = (role?: string | null): boolean =>
  role === ROLE.SECRETAIRE_GENERAL || role === ROLE.SUPER_ADMIN;

export const isCommissaire = (role?: string | null): boolean =>
  role === ROLE.COMMISSAIRE_AUX_COMPTES;
