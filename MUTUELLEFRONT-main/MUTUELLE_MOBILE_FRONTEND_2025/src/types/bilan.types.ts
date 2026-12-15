/**
 * Bilans — lot L12 (BF-14).
 *
 * Miroir exact de BilanResponse (Contrat API API-02 §8). Les totaux viennent
 * du serveur : aucun n'est recomposé dans l'écran.
 */
import type { SensOperation, TypeOperation } from "./operation.types";

/** Portées de bilan reconnues par le contrat. */
export type PorteeBilan = "global" | "exercice" | "session";

export interface PeriodeBilan {
  debut: string | null;
  fin: string | null;
}

export interface LigneNatureBilan {
  type: TypeOperation;
  sens: SensOperation;
  montant: number;
  nombre: number;
}

export interface CaissesBilan {
  inscription: number;
  solidarite: number;
  epargne: number;
  total: number;
}

export interface TresorBilan {
  totalEpargnes: number;
  totalInterets: number;
}

export interface DettesBilan {
  detteInscription: number;
  detteSolidarite: number;
  detteEmprunt: number;
  total: number;
}

export interface EffectifsBilan {
  total: number;
  actifs: number;
  inactifs: number;
}

export interface PretsEnCoursBilan {
  nombre: number;
  montantTotal: number;
  resteDu: number;
}

export interface SessionBilan {
  agapePreleve: number;
  aidesVersees: number;
  interetsAccumules: number;
  interetsRedistribues: number;
}

/**
 * Enveloppe commune aux trois portées. Les blocs sans objet pour une portée
 * sont absents ou nuls : l'écran ne les affiche alors pas, plutôt que de
 * montrer un zéro qui n'a pas été calculé.
 */
export interface Bilan {
  portee: PorteeBilan;
  porteeId: string | null;
  porteeLibelle: string;
  periode: PeriodeBilan | null;
  natures: LigneNatureBilan[];
  totalEntrees: number;
  totalSorties: number;
  resultat: number;
  caisses?: CaissesBilan | null;
  tresor?: TresorBilan | null;
  dettes?: DettesBilan | null;
  effectifs?: EffectifsBilan | null;
  pretsEnCours?: PretsEnCoursBilan | null;
  session?: SessionBilan | null;
  calculeLe: string;
}
