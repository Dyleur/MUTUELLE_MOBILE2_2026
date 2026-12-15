import api from "../api/axiosInstance";
import { WEB_ENDPOINTS } from "../constants/api";
import { SavingTransaction } from "../types/saving.types";
import { unwrap } from "../adapters/webBackendData";
import { fetchHistoriqueMembre, fetchJournal } from "./operation.service";
import type { Operation } from "../types/operation.types";

/**
 * Mouvements d'épargne — lot L16 (BF-20).
 *
 * Avant ce lot, la liste fusionnait /api/versements et /api/sorties dans le
 * client, sans lire le statut : une demande en attente ou refusée s'affichait
 * comme un dépôt réalisé. La source est désormais le journal des opérations,
 * qui ne contient que des mouvements validés.
 *
 * Natures retenues ici : EPARGNE (dépôt), RETRAIT (retrait versé) et INTERET
 * nominatif. La forme `SavingTransaction` attendue par les écrans est
 * conservée : aucun écran n'est refondu.
 */

const LIBELLE_NATURE: Record<string, string> = {
  EPARGNE: "Dépôt épargne",
  RETRAIT: "Retrait épargne",
  INTERET: "Intérêt crédité",
};

const TYPE_ECRAN: Record<string, SavingTransaction["type_transaction"]> = {
  EPARGNE: "DEPOT",
  RETRAIT: "RETRAIT",
  INTERET: "INTERET",
};

/** Projection d'une écriture du journal vers la forme attendue par les écrans. */
const versMouvementEpargne = (operation: Operation): SavingTransaction => ({
  id: operation.id,
  membre: operation.membreId ?? "",
  membre_info: undefined,
  type_transaction: TYPE_ECRAN[operation.type] ?? "DEPOT",
  type_transaction_display: LIBELLE_NATURE[operation.type] ?? operation.type,
  montant: operation.montant,
  session: operation.sessionId ?? "",
  session_nom: "",
  date_transaction: operation.dateOperation,
  notes: operation.libelle ?? "",
  amount: operation.montant,
  transactionType: operation.type,
  transactionDirection: operation.sens === "ENTREE" ? "CREDIT" : "DEBIT",
  accountMemberId: operation.membreId as any,
  memberFullName: operation.membreNom ?? "",
  createdAt: operation.dateOperation,
});

/** Natures du journal qui relèvent de l'écran Épargne. */
const NATURES_EPARGNE = ["EPARGNE", "RETRAIT", "INTERET"];

export const fetchSavings = async (
  params?: Record<string, any>
): Promise<SavingTransaction[]> => {
  const membreId = params?.membre ?? params?.memberId ?? params?.membreId;

  // Quand un membre est demandé, le serveur applique lui-même le
  // cloisonnement : le client ne filtre pas une liste globale.
  const operations = membreId
    ? await fetchHistoriqueMembre(String(membreId))
    : await fetchJournal();

  return operations
    .filter((operation) => NATURES_EPARGNE.includes(operation.type))
    .map(versMouvementEpargne);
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
