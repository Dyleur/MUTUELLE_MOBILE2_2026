/**
 * Types des objets renvoyés par le backend — recopiés des entités et DTO Java
 * (mutuelle_web/Backend_Mutuelle/src/main/java/com/mutuelle/api). Montants : nombres (BigDecimal
 * sérialisé par Jackson) ; dates : chaînes ISO (LocalDateTime).
 */
export interface Membre {
  id: string;
  nom: string;
  prenom: string;
  couriel: string;
  telephone: string;
  photo?: string | null;
  compteVerifie?: boolean;
  inscriptionPayee?: boolean;
  solidaritePayee?: boolean;
  detteSolidarite?: number;
  detteInscription?: number;
  epargne?: number;
  interet?: number;
  dette?: number;
  /** Statut du rapport : « En règle », « Insolvable », « Inactif »… (valeur serveur). */
  etat?: string;
  actif?: boolean;
  courielEnAttente?: string | null;
  expirationConfirmationCouriel?: string | null;
  dateCreation?: string;
  dateDerniereConnexion?: string | null;
}

export type IntitulePoste = "SECRETAIRE_GENERAL" | "TRESORIER" | "PRESIDENT" | string;

export interface Poste {
  id: string;
  intitule: IntitulePoste;
  description?: string;
  login: string;
  dateCreation?: string;
  dateDerniereConnexion?: string | null;
  membre?: Membre | null;
}

export interface LoginResponse<T = unknown> {
  success: boolean;
  message: string;
  data: T | null;
}

export type RaisonVersement = "inscription" | "epargne" | "solidarite";
export type StatutVersement = "en_attente" | "accepte";

export interface Versement {
  id: string;
  montant: number;
  dateVersement: string;
  membre?: Membre | null;
  raison: RaisonVersement;
  statut: StatutVersement;
  description?: string | null;
}

export type StatutSortie =
  | "en_attente_secretaire_general"
  | "en_attente_tresorier"
  | "accepte_par_sg_refuse_par_tr"
  | "accepte_par_sg_accepte_par_tr"
  | "refuse_par_sg_accepte_par_tr"
  | "refuse_par_sg_refuse_par_tr";

export interface Sortie {
  id: string;
  montant: number;
  dateSortie: string;
  membre?: Membre | null;
  /** pret, retrait ou type d'aide (valeur serveur). */
  raison: string;
  statut: StatutSortie;
}

export interface Pret {
  id: string;
  montant: number;
  datePret: string;
  membre?: Membre | null;
  raison?: string | null;
  montantARembourser?: number;
  dateEcheance?: string | null;
  statut?: string;
  dateRemboursement?: string | null;
  /** Nombre de pénalités de retard déjà ajoutées au montant à rembourser (backend V31). */
  penalitesAppliquees?: number | null;
  dateDernierePenalite?: string | null;
}

export interface Remboursement {
  id: string;
  dateRemboursement: string;
  pret?: Pret | null;
  montant: number;
  statut?: string;
}

export interface Exercice {
  id: string;
  dateOuverture: string;
  dateFermeture?: string | null;
  statut: string;
}

export interface ParametresGeneraux {
  id: string;
  montantInscription: number;
  mensualiteRenflouement: number;
  nbMoisRenflouement: number;
  complementRenflouement: number;
  forfaitRenflouement: number;
  montantSolidarite: number;
  tauxInteretEmprunts: number;
  montantPenaliteRetard: number;
  facteurEmprunt: number;
  dureeMaximaleEmprunt: number;
  caisseInscriptions: number;
  caisseSolidarites: number;
  caisseEpargnes: number;
  singletonGuard?: number;
}

export interface ParametresAide {
  id: string;
  typeAide: string;
  montant: number;
}

export interface EligibilityResponse {
  eligible: boolean;
  message?: string | null;
  montantMaximum?: number | null;
  facteurEmprunt?: number | null;
}

export interface SoldeTotalResponse {
  epargne: number;
  interet: number;
  soldeTotal: number;
}

export interface DettesResponse {
  membreId: string;
  detteSolidarite: number;
  detteRenflouement: number;
  detteEmprunt: number;
  detteInscription: number;
  total: number;
}

export interface OperationResponse {
  id: string;
  type: string;
  sens: string;
  caisse: string;
  montant: number;
  membreId?: string | null;
  membreNom?: string | null;
  exerciceId?: string | null;
  sessionId?: string | null;
  referenceType?: string | null;
  referenceId?: string | null;
  operationParenteId?: string | null;
  libelle?: string | null;
  dateOperation: string;
}

export interface BilanResponse {
  portee: string;
  porteeId?: string | null;
  porteeLibelle?: string | null;
  periode?: { debut?: string | null; fin?: string | null } | null;
  natures: { type: string; sens: string; montant: number; nombre: number }[];
  totalEntrees: number;
  totalSorties: number;
  resultat: number;
  caisses: { inscription: number; solidarite: number; epargne: number; total: number };
  tresor: { totalEpargnes: number; totalInterets: number };
  dettes: { detteInscription: number; detteSolidarite: number; detteEmprunt: number; total: number };
  effectifs: { total: number; actifs: number; inactifs: number };
  pretsEnCours: { nombre: number; montantTotal: number; resteDu: number };
  session?: { agapePreleve: number; aidesVersees: number; interetsAccumules: number; interetsRedistribues: number } | null;
  calculeLe?: string;
}
