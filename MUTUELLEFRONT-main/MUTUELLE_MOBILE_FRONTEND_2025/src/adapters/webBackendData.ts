/**
 * Adaptateurs de données entre les endpoints du backend web réel et les
 * structures attendues par les écrans mobiles. Aucune valeur n'est inventée :
 * les champs absents de la base réelle restent vides ou non définis.
 */
import { STRINGS } from "../constants/strings";

export const unavailableMessage = STRINGS.notAvailableWithRealBackend;

/** Déballage uniforme des réponses (enveloppe {success,data} ou tableau nu). */
export const unwrap = (res: any): any => {
  const body = res?.data ?? res;
  if (body && typeof body === "object" && !Array.isArray(body) && "data" in body) {
    return body.data;
  }
  return body;
};

const asNumber = (value: unknown, fallback = 0): number => {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const n = Number(value);
    if (Number.isFinite(n)) return n;
  }
  return fallback;
};

const asText = (value: unknown, fallback = ""): string =>
  typeof value === "string" ? value : value === null || value === undefined ? fallback : String(value);

/**
 * Montants réellement payés par un membre.
 * La base ne stocke que les dettes résiduelles et les indicateurs de paiement :
 * le montant dû vient de `parametres_generaux`, jamais d'une valeur par défaut.
 */
export const calculatePaidAmounts = (
  m: any,
  fees?: { registrationFeeAmount?: number; solidarityFeeAmount?: number } | null
) => {
  const inscriptionDue = asNumber(fees?.registrationFeeAmount);
  const solidariteDue = asNumber(fees?.solidarityFeeAmount);
  const detteInscription = asNumber(m?.detteInscription);
  const detteSolidarite = asNumber(m?.detteSolidarite);
  return {
    registrationAmount:
      inscriptionDue > 0 && m?.inscriptionPayee === true
        ? Math.max(0, inscriptionDue - detteInscription)
        : 0,
    solidarityAmount:
      solidariteDue > 0 && m?.solidaritePayee === true
        ? Math.max(0, solidariteDue - detteSolidarite)
        : 0,
  };
};

/** Membre réel (`membres`) -> Member mobile. */
export const mapWebMembre = (
  m: any,
  fees?: { registrationFeeAmount?: number; solidarityFeeAmount?: number } | null
): any => {
  if (!m) return null;
  const prenom = asText(m.prenom);
  const nom = asText(m.nom);
  const detteInscription = asNumber(m.detteInscription);
  const detteSolidarite = asNumber(m.detteSolidarite);
  const paid = calculatePaidAmounts(m, fees);
  return {
    id: asText(m.id),
    authId: asText(m.id),
    firstname: prenom,
    lastname: nom,
    first_name: prenom,
    last_name: nom,
    nom_complet: [prenom, nom].filter(Boolean).join(" ") || asText(m.couriel),
    email: asText(m.couriel),
    telephone: asText(m.telephone),
    phone: asText(m.telephone),
    avatar: m.photo ? asText(m.photo) : null,
    role: "MEMBRE",
    isActive: m.etat !== "Inactif",
    createdAt: asText(m.dateCreation),
    updatedAt: asText(m.dateDerniereConnexion),
    // Montants calculés à partir des dettes réelles et des paramètres généraux
    savingAmount: asNumber(m.epargne),
    borrowAmount: asNumber(m.dette),
    unpaidRegistrationAmount: detteInscription,
    unpaidRenfoulement: detteSolidarite,
    solidarityAmount: paid.solidarityAmount,
    registrationAmount: paid.registrationAmount,
    etat: asText(m.etat),
    interet: asNumber(m.interet),
    dette: asNumber(m.dette),
    detteInscription: asNumber(m.detteInscription),
    detteSolidarite: asNumber(m.detteSolidarite),
    inscriptionPayee: !!m.inscriptionPayee,
    solidaritePayee: !!m.solidaritePayee,
    compteVerifie: !!m.compteVerifie,
    nom,
    prenom,
    couriel: asText(m.couriel),
    photo: m.photo ? asText(m.photo) : null,
    dateCreation: asText(m.dateCreation),
    dateDerniereConnexion: asText(m.dateDerniereConnexion),
  };
};

/** Exercice réel (`exercices`) -> Exercise mobile. */
export const mapWebExercice = (e: any): any => {
  if (!e) return null;
  const enCours = e.statut === "en cours";
  // La table `exercices` n'a pas de champ nom : le libellé est dérivé de la
  // date d'ouverture réellement enregistrée (aucune valeur inventée).
  const ouverture = asText(e.dateOuverture);
  const annee = /^\d{4}/.test(ouverture) ? ouverture.slice(0, 4) : "";
  const libelle = annee ? `Exercice ${annee}` : ouverture;
  return {
    id: asText(e.id),
    name: libelle,
    nom: libelle,
    startDate: asText(e.dateOuverture),
    date_debut: asText(e.dateOuverture),
    endDate: e.dateFermeture ? asText(e.dateFermeture) : undefined,
    date_fin: e.dateFermeture ? asText(e.dateFermeture) : undefined,
    status: enCours ? "IN_PROGRESS" : "CLOSED",
    statut: enCours ? "EN_COURS" : "TERMINEE",
    is_en_cours: enCours,
  };
};

/** Paramètres réels (`parametres_generaux`) -> MutuelleConfig mobile. */
export const mapWebParametres = (p: any): any => {
  if (!p) return null;
  return {
    id: asText(p.id),
    registrationFeeAmount: asNumber(p.montantInscription),
    solidarityFeeAmount: asNumber(p.montantSolidarite),
    loanInterestRatePercent: asNumber(p.tauxInteretEmprunts) * 100,
    loanPenaltyFixedAmount: asNumber(p.montantPenaliteRetard),
    coefficient_emprunt_max: p.facteurEmprunt ?? undefined,
    facteurEmprunt: p.facteurEmprunt ?? undefined,
    dureeMaximaleEmprunt: p.dureeMaximaleEmprunt ?? undefined,
    mensualiteRenflouement: p.mensualiteRenflouement ?? undefined,
    nbMoisRenflouement: p.nbMoisRenflouement ?? undefined,
    complementRenflouement: p.complementRenflouement ?? undefined,
    forfaitRenflouement: p.forfaitRenflouement ?? undefined,
    montant_inscription: asNumber(p.montantInscription),
    montant_solidarite: asNumber(p.montantSolidarite),
    taux_interet: asNumber(p.tauxInteretEmprunts),
    // Champs sans équivalent dans la base réelle : non renseignés
    agapeAmountPerMember: undefined,
    loanPenaltySessionThreshold: undefined,
    duree_exercice_mois: undefined,
    updatedAt: undefined,
    updatedBy: undefined,
    caisses: {
      inscriptions: asNumber(p.caisseInscriptions),
      solidarites: asNumber(p.caisseSolidarites),
      epargnes: asNumber(p.caisseEpargnes),
    },
  };
};

/** Type d'aide réel (`parametres_aides`) -> type d'assistance mobile. */
export const mapWebTypeAide = (a: any): any => ({
  id: asText(a?.id),
  name: asText(a?.typeAide),
  nom: asText(a?.typeAide),
  amount: asNumber(a?.montant),
  montant: asNumber(a?.montant),
  active: true,
});

/** Versement réel -> Transaction mobile (sans session ni direction comptable). */
export const mapWebVersement = (v: any, membres: Map<string, any> = new Map()): any => {
  const membre = membres.get(asText(v?.membreId ?? v?.membre?.id));
  return {
    id: asText(v?.id),
    amount: asNumber(v?.montant),
    montant: asNumber(v?.montant),
    transactionType:
      asText(v?.raison).toUpperCase() === "INSCRIPTION"
        ? "INSCRIPTION"
        : asText(v?.raison).toUpperCase() === "EPARGNE"
          ? "EPARGNE"
          : asText(v?.raison).toUpperCase() === "SOLIDARITE"
            ? "SOLIDARITE"
            : "REMBOURSSEMENT",
    type: asText(v?.raison).toUpperCase(),
    transactionDirection: "CREDIT",
    accountMemberId: asText(v?.membreId ?? v?.membre?.id),
    memberFullName: membre
      ? [membre.prenom, membre.nom].filter(Boolean).join(" ")
      : asText(v?.membre?.prenom && `${v.membre.prenom} ${v.membre.nom ?? ""}`.trim()),
    sessionId: null, // aucune session dans la base réelle
    createdAt: asText(v?.dateVersement),
    updatedAt: asText(v?.dateVersement),
    statut: asText(v?.statut),
    description: asText(v?.description),
  };
};

/** Sortie réelle -> Transaction mobile. */
export const mapWebSortie = (s: any, membres: Map<string, any> = new Map()): any => {
  const membre = membres.get(asText(s?.membreId ?? s?.membre?.id));
  const raison = asText(s?.raison).toUpperCase();
  const type = raison.includes("AIDE")
    ? "ASSISTANCE"
    : raison.includes("RETRAIT")
      ? "REMBOURSSEMENT"
      : "EMPRUNT";
  return {
    id: asText(s?.id),
    amount: asNumber(s?.montant),
    montant: asNumber(s?.montant),
    transactionType: type,
    type,
    transactionDirection: "DEBIT",
    accountMemberId: asText(s?.membreId ?? s?.membre?.id),
    memberFullName: membre
      ? [membre.prenom, membre.nom].filter(Boolean).join(" ")
      : "",
    sessionId: null,
    createdAt: asText(s?.dateSortie),
    updatedAt: asText(s?.dateSortie),
    statut: asText(s?.statut),
    description: raison,
  };
};

/** Construit la map id -> membre pour les libellés. */
export const buildMembreMap = (membres: any[]): Map<string, any> => {
  const map = new Map<string, any>();
  (membres || []).forEach((m) => map.set(asText(m?.id), m));
  return map;
};

export const toNumber = asNumber;
export const toText = asText;
