/**
 * Hooks des bilans — lot L12 (BF-14).
 * Les totaux affichés proviennent exclusivement du serveur.
 */
import { useQuery } from "@tanstack/react-query";

import {
  fetchBilan,
  fetchBilanExercice,
  fetchBilanGlobal,
  fetchBilanSession,
} from "../services/bilan.service";
import type { Bilan, PorteeBilan } from "../types/bilan.types";

/** Bilan global de la mutuelle. */
export function useBilanGlobal(actif = true) {
  return useQuery<Bilan>({
    queryKey: ["bilan", "global"],
    queryFn: fetchBilanGlobal,
    enabled: actif,
  });
}

/** Bilan d'un exercice. */
export function useBilanExercice(exerciceId?: string | null) {
  return useQuery<Bilan>({
    queryKey: ["bilan", "exercice", exerciceId],
    queryFn: () => fetchBilanExercice(String(exerciceId)),
    enabled: !!exerciceId,
  });
}

/** Bilan d'une session. */
export function useBilanSession(sessionId?: string | null) {
  return useQuery<Bilan>({
    queryKey: ["bilan", "session", sessionId],
    queryFn: () => fetchBilanSession(String(sessionId)),
    enabled: !!sessionId,
  });
}

/** Bilan de la portée sélectionnée dans l'écran. */
export function useBilan(portee: PorteeBilan, id?: string | null) {
  return useQuery<Bilan>({
    queryKey: ["bilan", portee, id ?? null],
    queryFn: () => fetchBilan(portee, id ?? undefined),
    enabled: portee === "global" ? true : !!id,
  });
}
