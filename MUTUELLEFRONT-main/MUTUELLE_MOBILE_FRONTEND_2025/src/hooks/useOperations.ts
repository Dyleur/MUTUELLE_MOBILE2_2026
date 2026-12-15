/**
 * Hooks du journal des opérations — lot L16 (BF-20, BF-21, BF-22).
 * Chaque hook expose les états chargement, erreur, vide et succès de React
 * Query : aucun écran n'affiche un succès avant la réponse du serveur.
 */
import { useQuery } from "@tanstack/react-query";

import {
  fetchDettesMembre,
  fetchEcrituresFilles,
  fetchHistoriqueMembre,
  fetchJournal,
  fetchOperation,
} from "../services/operation.service";
import type {
  DettesMembre,
  FiltreJournal,
  Operation,
} from "../types/operation.types";

/** Journal filtrable (comptes à responsabilité). */
export function useJournal(filtre?: FiltreJournal) {
  return useQuery<Operation[]>({
    queryKey: ["operations", filtre ?? {}],
    queryFn: () => fetchJournal(filtre),
  });
}

/** Historique d'un membre ; une liste vide est un résultat normal. */
export function useHistoriqueMembre(membreId?: string | null) {
  return useQuery<Operation[]>({
    queryKey: ["operations", "membre", membreId],
    queryFn: () => fetchHistoriqueMembre(String(membreId)),
    enabled: !!membreId,
  });
}

/** Détail d'une écriture. */
export function useOperation(id?: string | null) {
  return useQuery<Operation | null>({
    queryKey: ["operation", id],
    queryFn: () => fetchOperation(String(id)),
    enabled: !!id,
  });
}

/** Écritures filles d'une écriture parente (règle métier 4.3.2). */
export function useEcrituresFilles(id?: string | null) {
  return useQuery<Operation[]>({
    queryKey: ["operation", id, "ecritures-filles"],
    queryFn: () => fetchEcrituresFilles(String(id)),
    enabled: !!id,
  });
}

/** Vue consolidée des trois dettes d'un membre (BF-21). */
export function useDettesMembre(membreId?: string | null) {
  return useQuery<DettesMembre | null>({
    queryKey: ["dettes", membreId],
    queryFn: () => fetchDettesMembre(String(membreId)),
    enabled: !!membreId,
  });
}
