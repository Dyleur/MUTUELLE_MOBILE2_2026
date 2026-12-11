/**
 * Couche d'adaptation entre le backend web réel (mutuelle_web/Backend_Mutuelle)
 * et le modèle `User` attendu par l'application mobile.
 *
 * Aucune donnée n'est inventée : seuls les champs réellement renvoyés par
 * /api/auth/login-membre et /api/auth/login-administration sont utilisés.
 */
import { USE_REAL_WEB_BACKEND } from "../constants/api";
import { STRINGS } from "../constants/strings";
import { User } from "../types/user.types";

export type AccountKind = "membre" | "administration";

export const isRealWebMode = (): boolean => USE_REAL_WEB_BACKEND;

export const unavailableError = (): Error => new Error(STRINGS.notAvailableWithRealBackend);

const asText = (value: unknown, fallback = ""): string => {
  if (typeof value === "string") return value;
  if (value === null || value === undefined) return fallback;
  return String(value);
};

/** Membre réel (table `membres`) -> User mobile. */
export const mapMembreToUser = (membre: any): User => {
  const prenom = asText(membre?.prenom);
  const nom = asText(membre?.nom);
  const couriel = asText(membre?.couriel);
  const photo = membre?.photo ? asText(membre.photo) : null;
  const dateCreation = asText(membre?.dateCreation);

  return {
    id: asText(membre?.id),
    username: couriel,
    email: couriel,
    first_name: prenom,
    last_name: nom,
    telephone: asText(membre?.telephone),
    role: "MEMBRE",
    photo_profil: photo,
    photo_profil_url: photo,
    nom_complet: [prenom, nom].filter(Boolean).join(" ") || couriel || "Membre",
    is_membre: true,
    is_administrateur: false,
    is_staff: false,
    date_creation: dateCreation,
    date_modification: dateCreation,
    // `compteVerifie` = compte activé, `etat` = situation financière réelle.
    is_active: membre?.etat !== "Inactif",
    firstname: prenom,
    lastname: nom,
    phone: asText(membre?.telephone),
    avatar: photo ?? undefined,
    userRefId: asText(membre?.id),
    webProfile: membre,
  };
};

/** Poste réel (table `postes`) -> User mobile avec droits administrateur. */
export const mapPosteToUser = (poste: any): User => {
  const membre = poste?.membre;
  const intitule = asText(poste?.intitule, "ADMINISTRATEUR");
  const prenom = asText(membre?.prenom);
  const nom = asText(membre?.nom);
  const photo = membre?.photo ? asText(membre.photo) : null;
  const dateCreation = asText(poste?.dateCreation);

  return {
    id: asText(poste?.id),
    username: asText(poste?.login),
    email: asText(poste?.login),
    first_name: prenom || intitule,
    last_name: nom,
    telephone: asText(membre?.telephone),
    role: intitule,
    photo_profil: photo,
    photo_profil_url: photo,
    nom_complet: [prenom, nom].filter(Boolean).join(" ") || intitule,
    is_membre: false,
    is_administrateur: true,
    is_staff: true,
    date_creation: dateCreation,
    date_modification: dateCreation,
    is_active: true,
    firstname: prenom || intitule,
    lastname: nom,
    phone: asText(membre?.telephone),
    avatar: photo ?? undefined,
    adminProfile: {
      id: asText(poste?.id),
      intitule,
      login: asText(poste?.login),
      description: asText(poste?.description),
      membre,
    },
    webProfile: poste,
  };
};

/** Détecte la forme de la réponse sans se fier uniquement au type de login demandé. */
export const mapWebLoginDataToUser = (data: any, kind: AccountKind): User => {
  if (data?.intitule || (kind === "administration" && data?.login)) {
    return mapPosteToUser(data);
  }
  return mapMembreToUser(data);
};
