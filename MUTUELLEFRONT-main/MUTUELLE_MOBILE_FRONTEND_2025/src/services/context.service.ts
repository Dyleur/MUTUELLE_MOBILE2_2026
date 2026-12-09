import api from "../api/axiosInstance";
import { WEB_ENDPOINTS } from "../constants/api";
import { AppContext } from "../types/context.types";
import { getStoredUser } from "./auth.service";
import {
  mapWebExercice,
  mapWebParametres,
  mapWebTypeAide,
  toText,
  unwrap,
} from "../adapters/webBackendData";

/**
 * Le backend web réel n'expose pas `/api/context`. Le contexte est reconstruit
 * côté client à partir des seuls endpoints existants, sans cache local de JWT.
 */
export const fetchAppContext = async (): Promise<AppContext> => {
  const user = await getStoredUser();
  const [exerciceRes, parametresRes, aidesRes] = await Promise.all([
    api.get(WEB_ENDPOINTS.exerciceEnCours).catch(() => null),
    api.get(WEB_ENDPOINTS.parametres).catch(() => null),
    api.get(WEB_ENDPOINTS.aidesParametres).catch(() => null),
  ]);

  const exercice = exerciceRes ? unwrap(exerciceRes) : null;
  const parametres = parametresRes ? unwrap(parametresRes) : null;
  const aides = aidesRes ? unwrap(aidesRes) : [];

  return {
    currentExercice: exercice ? mapWebExercice(exercice) : null,
    currentSession: null,
    config: mapWebParametres(parametres),
    typeAssistance: (Array.isArray(aides) ? aides : []).map(mapWebTypeAide),
    borrowingCeilingIntervals: [],
    authenticated: !!user,
    email: user?.email ?? "",
    authUserId: user?.id ?? null,
    role: user?.role ?? "",
    userRefId: user?.userRefId ?? null,
    memberProfile: user?.is_membre ? user?.webProfile ?? null : null,
    adminProfile: user?.is_administrateur
      ? {
          id: user?.adminProfile?.id ?? user?.id ?? "",
          firstname: user?.first_name ?? "",
          lastname: user?.last_name ?? "",
          phone: user?.telephone ?? null,
          avatar: user?.avatar ?? null,
          pin: "",
          active: true,
          role: user?.role ?? "",
          intitule: user?.role ?? "",
          membre: user?.adminProfile?.membre ?? null,
        }
      : null,
    accountMutuelle: null,
    member: !!user?.is_membre,
    admin: !!user?.is_administrateur,
    globalTotalAssistances: 0,
    globalTotalTransactions: 0,
    globalTotalAssistanceAmount: 0,
  };
};
