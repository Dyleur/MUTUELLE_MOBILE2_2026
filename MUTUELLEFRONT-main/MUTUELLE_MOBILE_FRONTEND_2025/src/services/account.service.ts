import api from "../api/axiosInstance";
import { WEB_ENDPOINTS } from "../constants/api";
import { MutuelleAccount, MemberAccount } from "../types/account.types";
import { handleApiErrorWithToast } from "../utils/errorHandler";
import { mapWebMembre, mapWebParametres, toNumber, unwrap } from "../adapters/webBackendData";

/**
 * La base réelle ne contient pas de table "compte". Les montants sont portés
 * par `membres` (épargne, dettes) et les caisses par `parametres_generaux`.
 * Aucun endpoint /api/accounts/* n'est appelé.
 */

const membreToAccount = (m: any, fees?: any): MemberAccount => {
  const member = mapWebMembre(m, fees);
  return {
    id: member.id,
    memberId: member.id,
    savingAmount: toNumber(m?.epargne),
    unpaidRegistrationAmount: toNumber(m?.detteInscription),
    solidarityAmount: member.solidarityAmount,
    unpaidSolidarityAmount: member.unpaidRenfoulement,
    borrowAmount: toNumber(m?.dette),
    // Aucun champ renflouement dans la base réelle : valeur neutre explicite.
    unpaidRenfoulement: 0,
    lastInterestDate: null,
    active: member.isActive,
    createdAt: member.createdAt,
    updatedAt: member.updatedAt,
  };
};

/** Caisses réelles lues dans /api/parametres. */
export const fetchMutuelleAccount = async (): Promise<MutuelleAccount> => {
  try {
    const response = await api.get(WEB_ENDPOINTS.parametres);
    const p = unwrap(response) ?? {};
    const savingAmount = toNumber(p.caisseEpargnes);
    const registrationAmount = toNumber(p.caisseInscriptions);
    const solidarityAmount = toNumber(p.caisseSolidarites);
    return {
      id: String(p.id ?? "parametres"),
      solde: savingAmount + registrationAmount + solidarityAmount,
      registrationAmount,
      solidarityAmount,
      // Aucune caisse d'emprunt distincte dans la base réelle.
      borrowAmount: 0,
      savingAmount,
      date_creation: "",
      date_modification: "",
    };
  } catch (error) {
    handleApiErrorWithToast(error, "Impossible de récupérer les caisses de la mutuelle");
    return {
      id: "parametres",
      solde: 0,
      registrationAmount: 0,
      solidarityAmount: 0,
      borrowAmount: 0,
      savingAmount: 0,
      date_creation: "",
      date_modification: "",
    };
  }
};

/** Comptes reconstruits à partir des membres réels (liste non paginée). */
const fetchFees = async () => {
  const response = await api.get(WEB_ENDPOINTS.parametres).catch(() => null);
  return response ? mapWebParametres(unwrap(response)) : null;
};

export const fetchMembersAccounts = async (): Promise<MemberAccount[]> => {
  try {
    const [response, fees] = await Promise.all([
      api.get(WEB_ENDPOINTS.membres),
      fetchFees(),
    ]);
    const data = unwrap(response);
    return (Array.isArray(data) ? data : []).map((m) => membreToAccount(m, fees));
  } catch (error) {
    handleApiErrorWithToast(error, "Impossible de récupérer les comptes membres");
    return [];
  }
};

export const fetchMemberAccountById = async (id: string): Promise<MemberAccount> => {
  const [response, fees] = await Promise.all([
    api.get(WEB_ENDPOINTS.membreById(id)),
    fetchFees(),
  ]);
  return membreToAccount(unwrap(response), fees);
};

export const fetchMemberAccountByMemberId = async (memberId: string): Promise<MemberAccount> => {
  const [response, fees] = await Promise.all([
    api.get(WEB_ENDPOINTS.membreById(memberId)),
    fetchFees(),
  ]);
  return membreToAccount(unwrap(response), fees);
};

/** Paramètres réels, utiles aux écrans qui vérifient la configuration. */
export const fetchParametres = async () => {
  const response = await api.get(WEB_ENDPOINTS.parametres);
  return mapWebParametres(unwrap(response));
};
