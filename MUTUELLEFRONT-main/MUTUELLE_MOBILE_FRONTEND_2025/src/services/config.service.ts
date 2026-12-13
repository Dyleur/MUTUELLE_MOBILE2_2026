import api from "../api/axiosInstance";
import { WEB_ENDPOINTS } from "../constants/api";
import { MutuelleConfig } from "../types/config.types";
import { mapWebParametres, unwrap } from "../adapters/webBackendData";

/** GET /api/parametres (singleton, sans id dans le chemin). */
export const fetchConfigCurrent = async (): Promise<MutuelleConfig> => {
  const response: any = await api.get(WEB_ENDPOINTS.parametres);
  return mapWebParametres(unwrap(response));
};

/** Traduction des champs mobile vers les colonnes réelles, sans invention. */
export const toWebParametres = (updates: Partial<MutuelleConfig>): Record<string, unknown> => {
  const payload: Record<string, unknown> = {};
  if (updates.registrationFeeAmount !== undefined) payload.montantInscription = updates.registrationFeeAmount;
  if (updates.solidarityFeeAmount !== undefined) payload.montantSolidarite = updates.solidarityFeeAmount;
  if (updates.loanInterestRatePercent !== undefined)
    payload.tauxInteretEmprunts = updates.loanInterestRatePercent / 100;
  if (updates.loanPenaltyFixedAmount !== undefined) payload.montantPenaliteRetard = updates.loanPenaltyFixedAmount;
  if (updates.coefficient_emprunt_max !== undefined) payload.facteurEmprunt = updates.coefficient_emprunt_max;
  if (updates.facteurEmprunt !== undefined) payload.facteurEmprunt = updates.facteurEmprunt;
  if (updates.dureeMaximaleEmprunt !== undefined) payload.dureeMaximaleEmprunt = updates.dureeMaximaleEmprunt;
  if (updates.mensualiteRenflouement !== undefined) payload.mensualiteRenflouement = updates.mensualiteRenflouement;
  if (updates.nbMoisRenflouement !== undefined) payload.nbMoisRenflouement = updates.nbMoisRenflouement;
  if (updates.complementRenflouement !== undefined) payload.complementRenflouement = updates.complementRenflouement;
  if (updates.forfaitRenflouement !== undefined) payload.forfaitRenflouement = updates.forfaitRenflouement;
  return payload;
};

export const updateMutuelleConfig = async (
  configUpdates: Partial<MutuelleConfig>,
  _idconf?: string
): Promise<MutuelleConfig> => {
  // Le backend attends l'entité complète : on part des valeurs réelles puis on
  // n'applique que les champs explicitement modifiés (aucune valeur inventée).
  const current: any = unwrap(await api.get(WEB_ENDPOINTS.parametres)) ?? {};
  const payload = {
    id: current.id,
    montantInscription: current.montantInscription,
    mensualiteRenflouement: current.mensualiteRenflouement,
    nbMoisRenflouement: current.nbMoisRenflouement,
    complementRenflouement: current.complementRenflouement,
    forfaitRenflouement: current.forfaitRenflouement,
    montantSolidarite: current.montantSolidarite,
    tauxInteretEmprunts: current.tauxInteretEmprunts,
    montantPenaliteRetard: current.montantPenaliteRetard,
    facteurEmprunt: current.facteurEmprunt,
    dureeMaximaleEmprunt: current.dureeMaximaleEmprunt,
    caisseInscriptions: current.caisseInscriptions,
    caisseSolidarites: current.caisseSolidarites,
    caisseEpargnes: current.caisseEpargnes,
    singletonGuard: current.singletonGuard,
    ...toWebParametres(configUpdates),
  };
  const response: any = await api.put(WEB_ENDPOINTS.parametres, payload);
  return mapWebParametres(unwrap(response));
};

export const updateCurrentMutuelleConfig = async (
  configUpdates: Partial<MutuelleConfig>
): Promise<MutuelleConfig> => updateMutuelleConfig(configUpdates);

/** Le backend web ouvre un exercice sans corps (pas de nom personnalisé). */
export const createNewExercise = async (_exerciseData?: {
  nom?: string;
  date_debut?: string;
  date_fin?: string;
}): Promise<any> => {
  const response: any = await api.post(WEB_ENDPOINTS.exercicesOuvrir);
  return unwrap(response);
};
