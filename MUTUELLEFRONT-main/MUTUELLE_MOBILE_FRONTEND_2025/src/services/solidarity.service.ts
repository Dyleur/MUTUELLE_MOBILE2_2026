import api from "../api/axiosInstance";
import { WEB_ENDPOINTS } from "../constants/api";
import { SolidarityPayment, SocialFund } from "../types/solidarity.types";
import { handleApiErrorWithToast } from "../utils/errorHandler";
import {
  buildMembreMap,
  mapWebVersement,
  toNumber,
  toText,
  unwrap,
} from "../adapters/webBackendData";

/**
 * Solidarité réelle : versements `raison = solidarite` et caisse `caisseSolidarites`.
 * Aucun endpoint /api/solidarite/* n'existe dans le backend web.
 */

const fetchMembresMap = async (): Promise<Map<string, any>> => {
  try {
    const response = await api.get(WEB_ENDPOINTS.membres);
    const data = unwrap(response);
    return buildMembreMap(Array.isArray(data) ? data : []);
  } catch {
    return new Map();
  }
};

const toPayment = (v: any, membres: Map<string, any>): SolidarityPayment => {
  const t = mapWebVersement(v, membres);
  const membre = membres.get(String(t.accountMemberId));
  return {
    id: t.id,
    membre: String(t.accountMemberId),
    membre_info: {
      id: t.accountMemberId,
      firstname: toText(membre?.prenom ?? t.memberFullName?.split(" ")[0]),
      lastname: toText(membre?.nom ?? t.memberFullName?.split(" ").slice(1).join(" ")),
      email: toText(membre?.couriel),
      isActive: true,
      phone: toText(membre?.telephone),
    },
    session: "",
    session_nom: "",
    montant: t.amount,
    date_paiement: t.createdAt,
    notes: t.description,
  };
};

export const fetchSolidarityPayments = async (
  params?: Record<string, any>
): Promise<SolidarityPayment[]> => {
  const membreId = params?.membre ?? params?.membreId ?? params?.memberId;
  if (!membreId) return [];
  try {
    const response = await api.get(WEB_ENDPOINTS.versements, {
      params: { raison: "solidarite" },
    });
    const data = unwrap(response);
    const membres = await fetchMembresMap();
    return (Array.isArray(data) ? data : [])
      .filter((v: any) => String(v?.membre?.id ?? v?.membreId) === String(membreId))
      .map((v: any) => toPayment(v, membres));
  } catch (error) {
    handleApiErrorWithToast(error, "Impossible de récupérer les versements de solidarité");
    return [];
  }
};

export const fetchAllSolidarityPayments = async (): Promise<SolidarityPayment[]> => {
  try {
    const [response, membres] = await Promise.all([
      api.get(WEB_ENDPOINTS.versements, { params: { raison: "solidarite" } }),
      fetchMembresMap(),
    ]);
    const data = unwrap(response);
    return (Array.isArray(data) ? data : []).map((v: any) => toPayment(v, membres));
  } catch (error) {
    handleApiErrorWithToast(error, "Impossible de récupérer les versements de solidarité");
    return [];
  }
};

/** POST /api/versements/solidarite { membreId, montant }. */
export const createSolidarityPayment = async (payload: any): Promise<SolidarityPayment> => {
  const membreId = String(payload.membre ?? payload.membreId ?? payload.memberId ?? "");
  const montant = Number(payload.montant);
  const response = await api.post(WEB_ENDPOINTS.versementSolidarite, { membreId, montant });
  const data = unwrap(response) ?? {};
  return {
    id: toText(data?.id),
    membre: membreId,
    membre_info: {} as SolidarityPayment["membre_info"],
    session: "",
    session_nom: "",
    montant,
    date_paiement: toText(data?.dateVersement ?? new Date().toISOString()),
    notes: toText(data?.description),
  };
};

/** POST /api/sorties/demande-aide { membreId, typeAide } — aide (« agape »). */
export const createAideRequest = async (payload: any): Promise<any> => {
  const membreId = String(payload.membre ?? payload.membreId ?? payload.memberId ?? "");
  const typeAide = String(payload.typeAide ?? payload.type ?? "");
  const response = await api.post(WEB_ENDPOINTS.demandeAide, { membreId, typeAide });
  return unwrap(response);
};

/** Fonds social réel : caisseSolidarites issue de /api/parametres. */
export const fetchSocialFundCurrent = async (
  currentSession?: any,
  _allPayments?: any[]
): Promise<SocialFund> => {
  try {
    const response = await api.get(WEB_ENDPOINTS.parametres);
    const p = unwrap(response) ?? {};
    return {
      id: toText(p.id ?? "parametres"),
      exercice: "current",
      exercice_nom: "Exercice courant",
      montant_total: toNumber(p.caisseSolidarites),
      mouvements_recents: [],
      date_creation: "",
      date_modification: "",
    };
  } catch (error) {
    handleApiErrorWithToast(error, "Impossible de récupérer le fonds social");
    return {
      id: "parametres",
      exercice: "current",
      exercice_nom: "Exercice courant",
      montant_total: 0,
      mouvements_recents: [],
      date_creation: "",
      date_modification: "",
    };
  }
};

/** Total réellement versé par un membre au titre de la solidarité. */
export const fetchMemberSolidarityTotal = async (memberId: string): Promise<{ total: number }> => {
  try {
    const response = await api.get(WEB_ENDPOINTS.versements, {
      params: { raison: "solidarite" },
    });
    const data = unwrap(response);
    const total = (Array.isArray(data) ? data : [])
      .filter((v: any) => String(v?.membre?.id ?? v?.membreId) === String(memberId))
      .reduce((sum: number, v: any) => sum + toNumber(v?.montant), 0);
    return { total };
  } catch {
    return { total: 0 };
  }
};
