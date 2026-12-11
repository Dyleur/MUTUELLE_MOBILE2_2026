import api from "../api/axiosInstance";
import { WEB_ENDPOINTS } from "../constants/api";
import { Transaction, TransactionPage } from "../types";
import {
  buildMembreMap,
  mapWebSortie,
  mapWebVersement,
  unwrap,
} from "../adapters/webBackendData";

/**
 * Le backend web réel ne possède pas de table `transactions` : les opérations
 * sont réparties entre `versements` (crédits) et `sorties` (débits).
 */
const loadAll = async (): Promise<Transaction[]> => {
  const [membresRes, versementsRes, sortiesRes] = await Promise.all([
    api.get(WEB_ENDPOINTS.membres),
    api.get(WEB_ENDPOINTS.versements),
    api.get(WEB_ENDPOINTS.sorties),
  ]);

  const membres = unwrap(membresRes);
  const versements = unwrap(versementsRes);
  const sorties = unwrap(sortiesRes);
  const map = buildMembreMap(Array.isArray(membres) ? membres : []);

  const credits = (Array.isArray(versements) ? versements : []).map((v) =>
    mapWebVersement(v, map)
  );
  const debits = (Array.isArray(sorties) ? sorties : []).map((s) => mapWebSortie(s, map));

  return [...credits, ...debits].sort((a, b) =>
    String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? ""))
  );
};

export const fetchTransactions = async (
  params?: Record<string, any>
): Promise<Transaction[]> => {
  let items = await loadAll();

  if (params?.type) {
    const wanted = String(params.type).toUpperCase();
    items = items.filter((t) => String(t.transactionType).toUpperCase() === wanted);
  }
  if (params?.membreId || params?.memberId) {
    const wanted = String(params.membreId ?? params.memberId);
    items = items.filter((t) => String(t.accountMemberId) === wanted);
  }
  if (typeof params?.limit === "number") {
    items = items.slice(0, params.limit);
  }
  return items;
};

export const fetchTransactionsPaginate = async (
  params?: Record<string, any>
): Promise<TransactionPage> => {
  const items = await fetchTransactions(params);
  const page = Number(params?.page ?? 0);
  const size = Number(params?.size ?? 20);
  return {
    data: items.slice(page * size, (page + 1) * size),
    totalElements: items.length,
    totalPages: Math.ceil(items.length / size),
    currentPage: page,
    pageSize: size,
  };
};

export const fetchTransactionById = async (id: string | number): Promise<Transaction> => {
  const items = await loadAll();
  const found = items.find((t) => String(t.id) === String(id));
  if (!found) throw new Error("Opération introuvable dans la base réelle");
  return found;
};

/** Récupère les versements de type épargne : GET /api/versements?raison=epargne */
export const fetchEpargneTransactions = async (membreId?: string | number): Promise<any[]> => {
  const params: Record<string, any> = { raison: "epargne" };
  if (membreId !== undefined) {
    params.membreId = String(membreId);
  }
  const response: any = await api.get(WEB_ENDPOINTS.versements, { params }).catch(() => null);
  const body = response?.data ?? response;
  const raw = body?.data ?? body?.versements ?? body ?? [];
  return Array.isArray(raw) ? raw : [];
};
