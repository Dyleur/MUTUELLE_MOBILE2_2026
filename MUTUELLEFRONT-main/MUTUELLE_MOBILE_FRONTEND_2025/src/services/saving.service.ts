import api from "../api/axiosInstance";
import { WEB_ENDPOINTS } from "../constants/api";
import { SavingTransaction } from "../types/saving.types";
import { buildMembreMap, mapWebSortie, mapWebVersement, unwrap } from "../adapters/webBackendData";

/**
 * Épargne réelle : versements `raison = epargne` et retraits (sorties).
 * Les types sont déduits de la raison réellement enregistrée en base.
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

export const fetchSavings = async (params?: Record<string, any>): Promise<SavingTransaction[]> => {
  const [versementsRes, sortiesRes, membres] = await Promise.all([
    api.get(WEB_ENDPOINTS.versements, { params: { raison: "epargne" } }).catch(() => null),
    api.get(WEB_ENDPOINTS.sorties).catch(() => null),
    fetchMembresMap(),
  ]);

  const versements = unwrap(versementsRes) ?? [];
  const sorties = unwrap(sortiesRes) ?? [];

  const depots = (Array.isArray(versements) ? versements : [])
    .map((v: any) => mapWebVersement(v, membres))
    .filter((t: any) => String(t.type).toLowerCase() === "epargne")
    .map((t: any): SavingTransaction => ({
      id: t.id,
      membre: t.accountMemberId,
      membre_info: undefined,
      type_transaction: "DEPOT",
      type_transaction_display: "Dépôt épargne",
      montant: t.amount,
      session: "",
      session_nom: "",
      date_transaction: t.createdAt,
      notes: t.description ?? "",
      amount: t.amount,
      transactionType: "EPARGNE",
      transactionDirection: "CREDIT",
      accountMemberId: t.accountMemberId,
      memberFullName: t.memberFullName,
      createdAt: t.createdAt,
    }));

  const retraits = (Array.isArray(sorties) ? sorties : [])
    .map((s: any) => mapWebSortie(s, membres))
    .filter((t: any) => String(t.description ?? "").toLowerCase().includes("retrait"))
    .map((t: any): SavingTransaction => ({
      id: t.id,
      membre: t.accountMemberId,
      membre_info: undefined,
      type_transaction: "RETRAIT",
      type_transaction_display: "Retrait épargne",
      montant: t.amount,
      session: "",
      session_nom: "",
      date_transaction: t.createdAt,
      notes: t.description ?? "",
      amount: t.amount,
      transactionType: "REMBOURSEMENT",
      transactionDirection: "DEBIT",
      accountMemberId: t.accountMemberId,
      memberFullName: t.memberFullName,
      createdAt: t.createdAt,
    }));

  const all = [...depots, ...retraits];
  const memberId = params?.membre ?? params?.memberId ?? params?.membreId;
  return memberId
    ? all.filter((t) => String(t.accountMemberId) === String(memberId))
    : all;
};

/** Récupération de l'historique des dépôts épargne : GET /api/versements?raison=epargne */
export const fetchEpargneHistory = async (membreId?: string | number): Promise<any[]> => {
  const params: Record<string, any> = { raison: "epargne" };
  if (membreId !== undefined) {
    params.membreId = String(membreId);
  }
  const response: any = await api.get(WEB_ENDPOINTS.versements, { params }).catch(() => null);
  const body = response?.data ?? response;
  const raw = body?.data ?? body?.versements ?? body ?? [];
  const versements = Array.isArray(raw) ? raw : [];
  return versements;
};

/** Versement d'épargne : POST /api/versements/epargne { membreId, montant }. */
export const createSaving = async (payload: {
  membre: string | number;
  session?: string | number | null;
  montant: number;
  type_transaction?: string;
  notes?: string;
}): Promise<SavingTransaction> => {
  const membreId = String(payload.membre);
  const montant = Number(payload.montant);

  if (String(payload.type_transaction ?? "DEPOT").toUpperCase().includes("RETRAIT")) {
    const response = await api.post(WEB_ENDPOINTS.demandeRetrait, { membreId, montant });
    const data = unwrap(response) ?? {};
    return {
      id: String(data?.id ?? ""),
      membre: membreId,
      membre_info: undefined,
      type_transaction: "RETRAIT",
      montant,
      session: "",
      date_transaction: String(data?.dateSortie ?? new Date().toISOString()),
      notes: "",
    };
  }

  const response = await api.post(WEB_ENDPOINTS.versementEpargne, { membreId, montant });
  const data = unwrap(response) ?? {};
  return {
    id: String(data?.id ?? ""),
    membre: membreId,
    membre_info: undefined,
    type_transaction: "DEPOT",
    montant,
    session: "",
    date_transaction: String(data?.dateVersement ?? new Date().toISOString()),
    notes: String(data?.description ?? ""),
  };
};
