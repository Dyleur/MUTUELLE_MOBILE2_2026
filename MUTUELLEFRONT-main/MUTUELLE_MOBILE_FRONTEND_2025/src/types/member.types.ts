import { User } from './user.types';

export type MemberStatus = 'EN_REGLE' | 'NON_EN_REGLE' | 'SUSPENDU';

export interface MembersApiResponse {
  success: boolean;
  message: string;
  data: Member[];              // ⚠️ IMPORTANT: Contient seulement la page courante
  code: number;
  totalElements: number;       // 🎯 Nombre TOTAL de membres (ex: 59)
  totalPages: number;          // Nombre de pages (ex: 3)
  currentPage: number;         // Page actuelle (0-indexed)
  pageSize: number;            // Taille de page (ex: 20)
  timestamp: string;
}

// Member aligned with Swagger MemberResponseDTO
export interface Member {
  authId?: number | string;
  id: string | number; // UUID dans la base réelle
  firstname: string;
  lastname: string;
  phone: string;
  email: string;
  avatar: string | null;
  role: string;
  isActive: boolean;
  registrationAmount?: number;
  unpaidRegistrationAmount: number; // dette_inscription réelle
  savingAmount?: number; // épargne réelle
  solidarityAmount: number;
  borrowAmount: number; // dette réelle
  unpaidRenfoulement: number; // dette_solidarité réelle (fusionnée)
  idAccount?: string | number;
  pin?: string;
  createdAt: string;
  updatedAt: string;
  // Champs réels du backend web, conservés tels quels
  nom?: string;
  prenom?: string;
  couriel?: string;
  telephone?: string;
  photo?: string | null;
  etat?: string;
  interet?: number;
  dette?: number;
  detteInscription?: number;
  detteSolidarite?: number;
  inscriptionPayee?: boolean;
  solidaritePayee?: boolean;
  compteVerifie?: boolean;
  dateCreation?: string;
  dateDerniereConnexion?: string;
}


// Résumé du membre utilisé dans les réponses transactionnelles (membre_info)
export interface MemberSummary {
  id: string | number;
  firstname: string;
  lastname: string;
  email: string;
  isActive: boolean;
  phone: string;
}

// Données financières détaillées (si encore utilisées)
export interface MemberFinancialData {
  inscription: {
    montant_total_inscription: number;
    montant_paye_inscription: number;
    montant_restant_inscription: number;
    inscription_complete: boolean;
    pourcentage_inscription: number;
  };
  solidarite: {
    montant_solidarite_session_courante: number;
    montant_paye_session_courante: number;
    montant_restant_session_courante: number;
    solidarite_session_courante_complete: boolean;
    total_solidarite_due: number;
    total_solidarite_payee: number;
    dette_solidarite_cumul: number;
    solidarite_a_jour: boolean;
  };
  epargne: {
    epargne_base: number;
    retraits_pour_prets: number;
    interets_recus: number;
    retours_remboursements: number;
    epargne_totale: number;
    epargne_plus_interets: number;
    montant_interets_separe: number;
  };
  emprunt: {
    a_emprunt_en_cours: boolean;
    montant_emprunt_en_cours: number;
    montant_total_a_rembourser: number;
    montant_deja_rembourse: number;
    montant_restant_a_rembourser: number;
    pourcentage_rembourse: number;
    montant_max_empruntable: number;
    nombre_emprunts_total: number;
  };
  renflouement: {
    total_renflouement_du: number;
    total_renflouement_paye: number;
    solde_renflouement_du: number;
    renflouement_a_jour: boolean;
    nombre_renflouements: number;
  };
  resume_financier: {
    patrimoine_total: number;
    obligations_totales: number;
    situation_nette: number;
  };
}