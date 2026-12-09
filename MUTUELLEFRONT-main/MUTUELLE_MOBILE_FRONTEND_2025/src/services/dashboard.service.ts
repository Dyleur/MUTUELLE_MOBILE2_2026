// dashboard.service.ts — alimenté uniquement par les endpoints du backend web réel.
import api from "../api/axiosInstance";
import { WEB_ENDPOINTS } from "../constants/api";
import { DashboardData } from "../types/dashboard.types";
import { Member } from "../types/member.types";
import { handleApiErrorWithToast } from "../utils/errorHandler";
import {
  mapWebExercice,
  mapWebMembre,
  mapWebParametres,
  mapWebTypeAide,
  toNumber,
  unwrap,
} from "../adapters/webBackendData";

let cachedMembersList: Member[] = [];

export const getCachedMembers = (): Member[] => cachedMembersList;

/** GET /api/membres renvoie une liste nue : pas de pagination à parcourir. */
const fetchAllMembers = async (): Promise<Member[]> => {
  try {
    const response: any = await api.get(WEB_ENDPOINTS.membres);
    const raw = unwrap(response);
    const config = mapWebParametres(unwrap(await api.get(WEB_ENDPOINTS.parametres).catch(() => null)));
    const membres: Member[] = (Array.isArray(raw) ? raw : []).map((m) => mapWebMembre(m, config));
    cachedMembersList = membres;
    return membres;
  } catch (error) {
    handleApiErrorWithToast(error, "Impossible de récupérer la liste des membres");
    return [];
  }
};

/**
 * Tableau de bord administrateur construit à partir de :
 * /api/membres, /api/parametres, /api/exercices/en-cours, /api/aides-parametres, /api/prets.
 * Aucun appel à /api/context ni /api/accounts/mutuelle (inexistants côté web).
 */
export const fetchAdminDashboard = async (): Promise<DashboardData> => {
  try {
    const [membres, parametresRes, exerciceRes, aidesRes, pretsRes] = await Promise.all([
      fetchAllMembers(),
      api.get(WEB_ENDPOINTS.parametres).catch(() => null),
      api.get(WEB_ENDPOINTS.exerciceEnCours).catch(() => null),
      api.get(WEB_ENDPOINTS.aidesParametres).catch(() => null),
      api.get(WEB_ENDPOINTS.prets).catch(() => null),
    ]);

    const config = mapWebParametres(parametresRes ? unwrap(parametresRes) : null);
    const exercice = exerciceRes?.data ? mapWebExercice(unwrap(exerciceRes)) : null;
    const aides = aidesRes ? unwrap(aidesRes) : [];
    const prets = pretsRes ? unwrap(pretsRes) : [];
    const pretsArray = Array.isArray(prets) ? prets : [];
    const pretsEnCours = pretsArray.filter((p: any) => {
      const statut = String(p?.statut ?? "").toLowerCase();
      return statut.includes("en cours") || (statut.includes("non") && statut.includes("rembourse"));
    });

    return {
      tresor: {
        nombre_membres: membres.length,
        total_epargne: config?.caisses?.epargnes ?? 0,
      },
      fonds_social: {
        montant_total: config?.caisses?.solidarites ?? 0,
      },
      emprunts_en_cours: {
        nombre: pretsEnCours.length,
        montant_total: pretsEnCours.reduce(
          (sum: number, p: any) => sum + toNumber(p?.montantARembourser ?? p?.montant),
          0
        ),
      },
      exercice_courant: exercice
        ? {
            id: String(exercice.id),
            name: String(exercice.name ?? exercice.nom ?? ""),
            amount: 0,
            startDate: String(exercice.startDate ?? ""),
            endDate: String(exercice.endDate ?? ""),
          }
        : undefined,
      configuration: config
        ? {
            id: String(config.id ?? ""),
            registrationFeeAmount: Number(config.registrationFeeAmount ?? 0),
            loanInterestRatePercent: Number(config.loanInterestRatePercent ?? 0),
          }
        : undefined,
      types_assistance: (Array.isArray(aides) ? aides : []).map(mapWebTypeAide),
      alertes: membres.length === 0
        ? [{ message: "⚠️ Aucun membre trouvé", priorite: "MOYENNE", type: "INFO" }]
        : [],
    } as DashboardData;
  } catch (error) {
    handleApiErrorWithToast(error, "Impossible de charger le tableau de bord");
    return {
      tresor: { nombre_membres: 0, total_epargne: 0 },
      fonds_social: { montant_total: 0 },
      emprunts_en_cours: { nombre: 0 },
      alertes: [
        {
          message: "Impossible de charger les données. Vérifiez votre connexion.",
          priorite: "HAUTE",
          type: "ERROR",
        },
      ],
    };
  }
};
