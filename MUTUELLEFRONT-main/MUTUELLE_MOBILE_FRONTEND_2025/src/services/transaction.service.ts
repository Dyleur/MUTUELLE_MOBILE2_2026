/**
 * Historique des opérations — lot L16 (BF-20, BF-22).
 *
 * Avant ce lot, l'historique était reconstitué dans le client en fusionnant
 * /api/versements et /api/sorties : les demandes en attente et refusées y
 * apparaissaient comme des mouvements financiers, et deux écrans pouvaient
 * afficher deux totaux différents pour la même base.
 *
 * Désormais la source est unique : le journal des opérations du backend
 * commun, qui n'est alimenté qu'à la validation d'une opération. Les écrans
 * existants ne sont pas refondus — la forme `Transaction` qu'ils consomment
 * est conservée, seule son origine change.
 */
import { Transaction, TransactionPage } from "../types";
import {
  fetchHistoriqueMembre,
  fetchJournal,
  fetchOperation,
} from "./operation.service";
import type { Operation, TypeOperation } from "../types/operation.types";
import type { TransactionType } from "../types/transaction.types";

/**
 * Correspondance nature serveur → libellé de type attendu par les écrans.
 * Elle est explicite et totale : aucune nature n'est silencieusement
 * convertie en une autre.
 */
const TYPE_ECRAN: Record<TypeOperation, TransactionType> = {
  INSCRIPTION: "INSCRIPTION",
  SOLIDARITE: "SOLIDARITE",
  EPARGNE: "EPARGNE",
  RETRAIT: "RETRAIT",
  PRET: "EMPRUNT",
  REMBOURSEMENT: "REMBOURSEMENT",
  AIDE: "ASSISTANCE",
  AGAPE: "AGAPE",
  INTERET: "INTERET",
  PENALITE: "PENALITE",
  RENFLOUEMENT: "RENFOULEMENT",
};

/** Projection d'une écriture du journal vers la forme attendue par les écrans. */
const versTransaction = (operation: Operation): Transaction => {
  const type = TYPE_ECRAN[operation.type] ?? (operation.type as TransactionType);
  const credit = operation.sens === "ENTREE";

  return {
    id: operation.id,
    amount: operation.montant,
    transactionType: type,
    transactionDirection: credit ? "CREDIT" : "DEBIT",
    accountMemberId: operation.membreId ?? "",
    memberFullName: operation.membreNom ?? "Mutuelle",
    sessionId: operation.sessionId,
    createdAt: operation.dateOperation,
    updatedAt: operation.dateOperation,

    // Alias conservés pour les écrans déjà en place.
    type,
    montant: operation.montant,
    date: operation.dateOperation,
    description: operation.libelle ?? undefined,
  } as Transaction;
};

/**
 * Historique, filtré par le serveur dès que possible.
 *
 * Quand un membre est demandé, la route dédiée est appelée : le serveur
 * applique lui-même le cloisonnement, le client ne filtre pas une liste
 * globale qu'il n'aurait pas le droit de lire.
 */
export const fetchTransactions = async (
  params?: Record<string, any>
): Promise<Transaction[]> => {
  const membreId = params?.membreId ?? params?.memberId;

  const operations = membreId
    ? await fetchHistoriqueMembre(String(membreId))
    : await fetchJournal({
        type: params?.type ? String(params.type).toUpperCase() as TypeOperation : undefined,
        exerciceId: params?.exerciceId ? String(params.exerciceId) : undefined,
        sessionId: params?.sessionId ? String(params.sessionId) : undefined,
        debut: params?.debut ? String(params.debut) : undefined,
        fin: params?.fin ? String(params.fin) : undefined,
      });

  let items = operations.map(versTransaction);

  // Pour l'historique d'un membre, la route ne prend pas de filtre de nature :
  // le tri par type reste alors appliqué ici, sur des données déjà cloisonnées.
  if (membreId && params?.type) {
    const voulu = String(params.type).toUpperCase();
    items = items.filter(
      (t) => String(t.transactionType).toUpperCase() === voulu
    );
  }

  if (typeof params?.limit === "number") {
    items = items.slice(0, params.limit);
  }
  return items;
};

/** Pagination d'affichage ; le journal serveur est renvoyé en entier. */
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

/** Détail d'une écriture, lu directement sur sa route. */
export const fetchTransactionById = async (
  id: string | number
): Promise<Transaction> => {
  const operation = await fetchOperation(String(id));
  if (!operation) {
    throw new Error("Opération introuvable dans le journal");
  }
  return versTransaction(operation);
};
