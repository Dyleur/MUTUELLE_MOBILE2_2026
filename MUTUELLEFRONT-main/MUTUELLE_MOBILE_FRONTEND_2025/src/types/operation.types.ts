/**
 * Journal des opérations — lot L16 (BF-20, BF-21, BF-22).
 *
 * Ces types reprennent exactement les champs du Contrat API commun (API-02 §8,
 * OperationResponse et DettesResponse). Aucun champ n'est deviné ni ajouté
 * côté interface : ce que le serveur ne renvoie pas n'existe pas pour l'écran.
 */

/** Nature d'une écriture, valeurs de l'énumération serveur TypeOperation. */
export type TypeOperation =
  | "INSCRIPTION"
  | "SOLIDARITE"
  | "EPARGNE"
  | "RETRAIT"
  | "PRET"
  | "REMBOURSEMENT"
  | "AIDE"
  | "AGAPE"
  | "INTERET"
  | "PENALITE"
  | "RENFLOUEMENT";

/** Sens comptable de l'écriture. */
export type SensOperation = "ENTREE" | "SORTIE";

/** Caisse mouvementée (règle métier 4.3.4). */
export type CaisseOperation = "INSCRIPTION" | "SOLIDARITE" | "EPARGNE";

/** Une écriture du journal, telle que renvoyée par /api/operations. */
export interface Operation {
  id: string;
  type: TypeOperation;
  sens: SensOperation;
  caisse: CaisseOperation;
  montant: number;
  /** null pour une écriture de niveau mutuelle (agapè, intérêt retenu). */
  membreId: string | null;
  membreNom: string | null;
  exerciceId: string | null;
  sessionId: string | null;
  referenceType: string | null;
  referenceId: string | null;
  operationParenteId: string | null;
  libelle: string | null;
  dateOperation: string;
}

/** Filtres acceptés par GET /api/operations ; tout champ omis est neutralisé. */
export interface FiltreJournal {
  type?: TypeOperation;
  sens?: SensOperation;
  exerciceId?: string;
  sessionId?: string;
  /** Format ISO-8601, interprété par le serveur. */
  debut?: string;
  fin?: string;
}

/** Vue consolidée des trois dettes d'un membre (BF-21). */
export interface DettesMembre {
  membreId: string;
  detteSolidarite: number;
  detteRenflouement: number;
  detteEmprunt: number;
  detteInscription: number;
  total: number;
}

/** Libellés d'affichage des natures d'opération. */
export const LIBELLE_TYPE_OPERATION: Record<TypeOperation, string> = {
  INSCRIPTION: "Inscription",
  SOLIDARITE: "Solidarité",
  EPARGNE: "Épargne",
  RETRAIT: "Retrait",
  PRET: "Emprunt",
  REMBOURSEMENT: "Remboursement",
  AIDE: "Assistance",
  AGAPE: "Agapè",
  INTERET: "Intérêt",
  PENALITE: "Pénalité",
  RENFLOUEMENT: "Renflouement",
};

/** Libellés d'affichage des caisses. */
export const LIBELLE_CAISSE: Record<CaisseOperation, string> = {
  INSCRIPTION: "Caisse Inscription",
  SOLIDARITE: "Caisse Solidarité",
  EPARGNE: "Caisse Épargne",
};
