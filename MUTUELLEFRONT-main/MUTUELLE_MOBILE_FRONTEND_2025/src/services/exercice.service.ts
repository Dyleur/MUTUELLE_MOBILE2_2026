import api from "../api/axiosInstance";
import { WEB_ENDPOINTS } from "../constants/api";
import { Exercise } from "../types/exercise.types";
import { mapWebExercice, toText, unwrap, unavailableMessage } from "../adapters/webBackendData";

/** GET /api/exercices (seul chemin commun, mais contrat différent). */
export const fetchExercices = async (): Promise<Exercise[]> => {
  const response: any = await api.get(WEB_ENDPOINTS.exercices);
  const raw = unwrap(response);
  return (Array.isArray(raw) ? raw : []).map(mapWebExercice);
};

/** Le backend web n'a pas de GET /api/exercices/{id} : filtrage local. */
export const fetchExerciceById = async (id: string | number): Promise<Exercise> => {
  const exercices = await fetchExercices();
  const found = exercices.find((e) => String(e.id) === String(id));
  if (!found) throw new Error("Exercice introuvable dans la base réelle");
  return found;
};

/** GET /api/exercices/en-cours (204 si aucun exercice ouvert). */
export const fetchCurrentExercise = async (): Promise<Exercise | null> => {
  try {
    const response: any = await api.get(WEB_ENDPOINTS.exerciceEnCours);
    const raw = unwrap(response);
    return raw ? mapWebExercice(raw) : null;
  } catch (error: any) {
    if (error?.status === 204) return null;
    throw error;
  }
};

/** POST /api/exercices/ouvrir — aucun corps attendu par le backend réel. */
export const createExercice = async (_exerciceData: { name?: string }): Promise<Exercise> => {
  const response: any = await api.post(WEB_ENDPOINTS.exercicesOuvrir);
  const raw = unwrap(response);
  return mapWebExercice(raw?.exercice ?? raw);
};

export const updateExercice = async (
  _id: string,
  _updates: Partial<Exercise>
): Promise<Exercise> => {
  throw new Error(unavailableMessage);
};

/** Ouvrir / clôturer via les actions réelles du backend web. */
export const updateExerciceStatus = async (
  _id: string,
  newStatus: "IN_PROGRESS" | "CLOSED"
): Promise<Exercise> => {
  const endpoint =
    newStatus === "IN_PROGRESS"
      ? WEB_ENDPOINTS.exercicesOuvrir
      : WEB_ENDPOINTS.exercicesCloturer;
  const response: any = await api.post(endpoint);
  const raw = unwrap(response);
  return mapWebExercice(raw?.exercice ?? raw);
};

export const deleteExercice = async (id: string): Promise<void> => {
  await api.delete(`/api/exercices/${encodeURIComponent(id)}`);
};

export const exerciceIdAsString = toText;
