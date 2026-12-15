import api from "../api/axiosInstance";
import { WEB_ENDPOINTS } from "../constants/api";
import { SolidarityPayment, SocialFund } from "../types/solidarity.types";
import { handleApiErrorWithToast } from "../utils/errorHandler";
import { toNumber, toText, unwrap } from "../adapters/webBackendData";
import { fetchHistoriqueMembre, fetchJournal } from "./operation.service";
import type { Operation } from "../types/operation.types";

/**
 * Solidarité — lot L16 (BF-20).
 *
 * Avant ce lot, la liste lisait /api/versements sans tenir compte du statut :
 * une tranche de solidarité en attente ou refusée s'affichait comme un
 * paiement reçu. La source est désormais le journal des opérations, qui ne
 * contient que des mouvements validés.
 *
 * Le fonds social reste lu sur /api/parametres (caisseSolidarites), qui est
 * le solde de caisse tenu par le serveur.
 */

/** Projection d'une écriture SOLIDARITE vers la forme attendue par les écrans. */
const versPaiementSolidarite = (operation: Operation): SolidarityPayment => {
  const nomComplet = operation.membreNom ?? "";
  const morceaux = nomComplet.split(" ");
  return {
    id: operation.id,
    membre: operation.membreId ?? "",
    membre_info: {
      id: operation.membreId,
      firstname: morceaux[0] ?? "",
      lastname: morceaux.slice(1).join(" "),
      email: "",
      isActive: true,
      phone: "",
    } as SolidarityPayment["membre_info"],
    session: operation.sessionId ?? "",
    session_nom: "",
    montant: operation.montant,
    date_paiement: operation.dateOperation,
    notes: operation.libelle ?? "",
  };
};

export const fetchSolidarityPayments = async (
  params?: Record<string, any>
): Promise<SolidarityPayment[]> => {
  const membreId = params?.membre ?? params?.membreId ?? params?.memberId;
  if (!membreId) return [];
  try {
    // Route dédiée : le cloisonnement par membre est appliqué par le serveur.
    const operations = await fetchHistoriqueMembre(String(membreId));
    return operations
      .filter((operation) => operation.type === "SOLIDARITE")
      .map(versPaiementSolidarite);
  } catch (error) {
    handleApiErrorWithToast(error, "Impossible de récupérer les versements de solidarité");
    return [];
  }
};

export const fetchAllSolidarityPayments = async (): Promise<SolidarityPayment[]> => {
  try {
    const operations = await fetchJournal({ type: "SOLIDARITE" });
    return operations.map(versPaiementSolidarite);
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
