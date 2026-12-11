export type UserRole =
  | 'MEMBRE'
  | 'ADMINISTRATEUR'
  | 'PRESIDENT'
  | 'TRESORIER'
  | 'SECRETAIRE_GENERAL'
  | 'COMMISSAIRE_AUX_COMPTES'
  | 'SUPER_ADMIN';

export interface User {
  id: string | number; // ID can be number in new API
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  telephone: string;
  role: string; // "SUPER_ADMIN" | "ADMIN" | "MEMBER" (Broadened for safety)
  photo_profil: string | null;
  photo_profil_url: string | null;
  nom_complet: string;
  is_membre: boolean;
  is_administrateur: boolean;
  date_creation: string;
  date_modification: string;
  is_active: boolean;

  // New fields
  idAccount?: number;
  userRefId?: string | number;

  // Aliases for compatibility
  firstname?: string;
  lastname?: string;
  phone?: string;
  avatar?: string;
  is_staff?: boolean;

  // Données réelles du backend web (aucune valeur fabriquée)
  webProfile?: any;
  adminProfile?: {
    id: string;
    intitule: string;
    login?: string;
    description?: string;
    membre?: any;
  };
}