/**
 * Journal des opérations et historique — lot L16 (BF-20, BF-21, BF-22).
 *
 * Source unique de l'historique affiché : le journal du backend commun. Les
 * écrans n'additionnent plus les versements et les sorties pour reconstituer
 * un historique ; une demande en attente ou refusée n'y figure jamais.
 *
 * Routes du Contrat API commun (API-02 §6.10 et §6.2) :
 *   GET /api/operations
 *   GET /api/operations/membre/{membreId}
 *   GET /api/operations/{id}
 *   GET /api/operations/{id}/ecritures-filles
 *   GET /api/membres/{id}/dettes
 */
import api from "../api/axiosInstance";
import { WEB_ENDPOINTS } from "../constants/api";
import { unwrap } from "../adapters/webBackendData";
import type {
  DettesMembre,
  FiltreJournal,
  Operation,
} from "../types/operation.types";

const asNumber = (valeur: unknown): number => {
  if (typeof valeur === "number" && Number.isFinite(valeur)) return valeur;
  if (typeof valeur === "string" && valeur.trim() !== "") {
    const n = Number(valeur);
    if (Number.isFinite(n)) return n;
  }
  return 0;
};

const asTexteOuNull = (valeur: unknown): string | null =>
  valeur === null || valeur === undefined || valeur === "" ? null : String(valeur);

/**
 * Projection fidèle d'une écriture renvoyée par le serveur.
 * Aucun champ n'est complété ni recalculé ici.
 */
const mapOperation = (brut: any): Operation => ({
  id: String(brut?.id ?? ""),
  type: brut?.type,
  sens: brut?.sens,
  caisse: brut?.caisse,
  montant: asNumber(brut?.montant),
  membreId: asTexteOuNull(brut?.membreId),
  membreNom: asTexteOuNull(brut?.membreNom),
  exerciceId: asTexteOuNull(brut?.exerciceId),
  sessionId: asTexteOuNull(brut?.sessionId),
  referenceType: asTexteOuNull(brut?.referenceType),
  referenceId: asTexteOuNull(brut?.referenceId),
  operationParenteId: asTexteOuNull(brut?.operationParenteId),
  libelle: asTexteOuNull(brut?.libelle),
  dateOperation: String(brut?.dateOperation ?? ""),
});

const mapListe = (reponse: any): Operation[] => {
  const corps = unwrap(reponse);
  return Array.isArray(corps) ? corps.map(mapOperation) : [];
};

/**
 * Journal filtrable, réservé aux comptes à responsabilité.
 * Le filtrage est fait par le serveur : aucun critère n'est appliqué ici.
 */
export const fetchJournal = async (filtre?: FiltreJournal): Promise<Operation[]> => {
  const params: Record<string, string> = {};
  if (filtre?.type) params.type = filtre.type;
  if (filtre?.sens) params.sens = filtre.sens;
  if (filtre?.exerciceId) params.exerciceId = filtre.exerciceId;
  if (filtre?.sessionId) params.sessionId = filtre.sessionId;
  if (filtre?.debut) params.debut = filtre.debut;
  if (filtre?.fin) params.fin = filtre.fin;

  const reponse = await api.get(WEB_ENDPOINTS.operations, { params });
  return mapListe(reponse);
};

/**
 * Historique d'un membre. Une liste vide est un résultat légitime : la base
 * ne contient simplement aucune opération validée pour ce membre.
 */
export const fetchHistoriqueMembre = async (membreId: string): Promise<Operation[]> => {
  if (!membreId) return [];
  const reponse = await api.get(WEB_ENDPOINTS.operationsDuMembre(membreId));
  return mapListe(reponse);
};

/** Détail d'une écriture. */
export const fetchOperation = async (id: string): Promise<Operation | null> => {
  if (!id) return null;
  const reponse = await api.get(WEB_ENDPOINTS.operationById(id));
  const corps = unwrap(reponse);
  return corps ? mapOperation(corps) : null;
};

/** Écritures filles d'une écriture parente (règle métier 4.3.2). */
export const fetchEcrituresFilles = async (id: string): Promise<Operation[]> => {
  if (!id) return [];
  const reponse = await api.get(WEB_ENDPOINTS.operationEcrituresFilles(id));
  return mapListe(reponse);
};

/** Vue consolidée des trois dettes d'un membre (BF-21). */
export const fetchDettesMembre = async (membreId: string): Promise<DettesMembre | null> => {
  if (!membreId) return null;
  const reponse = await api.get(WEB_ENDPOINTS.dettesDuMembre(membreId));
  const corps = unwrap(reponse);
  if (!corps) return null;
  return {
    membreId: String(corps.membreId ?? membreId),
    detteSolidarite: asNumber(corps.detteSolidarite),
    detteRenflouement: asNumber(corps.detteRenflouement),
    detteEmprunt: asNumber(corps.detteEmprunt),
    detteInscription: asNumber(corps.detteInscription),
    total: asNumber(corps.total),
  };
};
