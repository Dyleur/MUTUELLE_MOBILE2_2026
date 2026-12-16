// @ts-ignore
// import { API_URL } from "@env"; 

// Backend web réel (mutuelle_web/Backend_Mutuelle). Adresse IP LAN pour le téléphone,
// également joignable depuis le navigateur sur la même machine.
// Surcharge possible : EXPO_PUBLIC_API_BASE_URL (ex. http://192.168.1.10:8080).
export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL || "http://10.97.145.254:8080";

// Source de vérité unique : backend web réel avec authentification bearer, sans mode mock.
export const USE_REAL_WEB_BACKEND = true;
export const IS_MOCK_MODE = !USE_REAL_WEB_BACKEND;

export const API_ENDPOINTS = {
  // Auth (backend web réel)
  login: "/api/auth/login-membre",
  loginMembre: "/api/auth/login-membre",
  loginAdministration: "/api/auth/login-administration",
  refresh: "/api/auth/refresh",
  logout: "/api/auth/logout",

  // Members
  memberMe: "/api/members/me",
  updateMemberMe: "/api/members/me",
  updatePin: "/api/members/me/pin",
  updatePassword: "/api/members/me/password",
  updateEmail: "/api/members/me/email",
  membersList: "/api/members",
  membersRegister: "/api/members/register",
  memberAvatar: "/api/members/me/avatar",
  memberById: (id: string) => `/api/members/${id}`,

  // Accounts
  mutuelleAccount: "/api/accounts/mutuelle",
  membersAccounts: "/api/accounts/members",
  memberAccountById: (id: string) => `/api/accounts/members/${id}`,
  memberAccountByMemberId: (memberId: string) => `/api/accounts/members/by-member/${memberId}`,

  // Transactions
  transactions: "/api/transactions",
  transactionById: (id: string) => `/api/transactions/${id}`,

  // Sessions — CRUD + actions dédiées
  sessions: "/api/sessions",
  sessionById: (id: string) => `/api/sessions/${id}`,
  sessionStart: (id: string) => `/api/sessions/${id}/start`,   // POST — Démarrer
  sessionClose: (id: string) => `/api/sessions/${id}/close`,   // POST — Clôturer
  sessionCurrent: "/api/sessions/current",

  // Exercices — CRUD + actions dédiées
  exercices: "/api/exercices",
  exerciceById: (id: string) => `/api/exercices/${id}`,
  exerciceStart: (id: string) => `/api/exercices/${id}/start`, // POST — Démarrer
  exerciceClose: (id: string) => `/api/exercices/${id}/close`, // POST — Clôturer
  exerciceCurrent: "/api/exercices/current",

  // Config
  configCurrent: "/api/config/current",
  configUpdate: "/api/config/update",
  configUpdateCurrent: "/api/config/current/update",

  // Épargne
  savings: "/api/epargne",
  contribution: "/api/contributions/pay",

  // Emprunts
  loanEmprunt: "/api/emprunts/emprunt",
  loanRepayment: "/api/emprunts/remboursement",

  // Solidarité
  solidarityPayer: "/api/solidarite/payer",
  solidarityMemberTotal: (id: string) => `/api/solidarite/membre/${id}/total`,
  solidarityMemberHistory: (id: string) => `/api/solidarite/membre/${id}/historique`,

  // Assistances
  assistances: "/api/assistances",
  assistanceTypes: "/api/assistances/types",
  assistanceTypeById: (id: string) => `/api/assistances/types/${id}`,

  // Bilans financiers
  bilanSessionMembers: (sessionId: string) => `/api/bilan/session/${sessionId}/membres`,
  bilanMutuelleSession: (sessionId: string) => `/api/bilan/mutuelle/session/${sessionId}`,
  bilanMutuelleSessionPdf: (sessionId: string) => `/api/bilan/mutuelle/session/${sessionId}/pdf`,
  bilanMutuelleExercice: (exerciceId: string) => `/api/bilan/mutuelle/exercice/${exerciceId}`,
  bilanMutuelleExercicePdf: (exerciceId: string) => `/api/bilan/mutuelle/exercice/${exerciceId}/pdf`,
  bilanExerciceMembers: (exerciceId: string) => `/api/bilan/exercice/${exerciceId}/membres`,
  bilanExerciceMembersPdf: (exerciceId: string) => `/api/bilan/exercice/${exerciceId}/membres/pdf`,
  bilanMembreSession: (memberId: string, sessionId: string) => `/api/bilan/membre/${memberId}/session/${sessionId}`,
  bilanMembreSessionPdf: (memberId: string, sessionId: string) => `/api/bilan/membre/${memberId}/session/${sessionId}/pdf`,
  bilanMembreExercice: (memberId: string, exerciceId: string) => `/api/bilan/membre/${memberId}/exercice/${exerciceId}`,
  bilanMembreExercicePdf: (memberId: string, exerciceId: string) => `/api/bilan/membre/${memberId}/exercice/${exerciceId}/pdf`,

  // Context
  context: "/api/context",
  sendTokenPush: "/api/notifications/push/token",

  renfoulements: "/api/renfoulements",
};

/** Endpoints réellement exposés par le backend web (schéma Flyway V1→V20). */
export const WEB_ENDPOINTS = {
  membres: "/api/membres",
  membreById: (id: string) => `/api/membres/${id}`,
  modifierMotDePasse: (id: string) => `/api/membres/${id}/modifier-mot-de-passe`,
  postes: "/api/postes",
  exercices: "/api/exercices",
  exerciceEnCours: "/api/exercices/en-cours",
  exercicesOuvrir: "/api/exercices/ouvrir",
  exercicesCloturer: "/api/exercices/cloturer",
  versements: "/api/versements",
  versementsEnAttente: "/api/versements/en-attente",
  versementInscription: "/api/versements/inscription",
  versementSolidarite: "/api/versements/solidarite",
  versementEpargne: "/api/versements/epargne",
  sorties: "/api/sorties",
  sortiesEnAttenteSg: "/api/sorties/en-attente-sg",
  sortiesEnAttenteTr: "/api/sorties/en-attente-tr",
  demandePret: "/api/sorties/demande-pret",
  demandeRetrait: "/api/sorties/demande-retrait",
  demandeAide: "/api/sorties/demande-aide",
  prets: "/api/prets",
  remboursements: "/api/remboursements",
  parametres: "/api/parametres",
  aidesParametres: "/api/aides-parametres",
  // Journal des opérations et historique — lot L16 (BF-20, BF-21, BF-22)
  operations: "/api/operations",
  operationsDuMembre: (membreId: string) => `/api/operations/membre/${membreId}`,
  operationById: (id: string) => `/api/operations/${id}`,
  operationEcrituresFilles: (id: string) => `/api/operations/${id}/ecritures-filles`,
  dettesDuMembre: (membreId: string) => `/api/membres/${membreId}/dettes`,

  // Bilans et export — lot L12 (BF-14)
  bilanGlobal: "/api/bilan/global",
  bilanExercice: (exerciceId: string) => `/api/bilan/exercice/${exerciceId}`,
  bilanSession: (sessionId: string) => `/api/bilan/session/${sessionId}`,
  bilanExport: (portee: string, id: string) => `/api/bilan/${portee}/${id}/export`,

  soldeTotal: (membreId: string) => `/api/membres/${membreId}/solde-total`,
  eligiblePret: (membreId: string) => `/api/membres/${membreId}/eligible-pret`,
  eligibleAide: (membreId: string) => `/api/membres/${membreId}/eligible-aide`,
};