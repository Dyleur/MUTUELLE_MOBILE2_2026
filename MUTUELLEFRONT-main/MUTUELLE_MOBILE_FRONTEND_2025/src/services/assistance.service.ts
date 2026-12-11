import api from "../api/axiosInstance";
import { WEB_ENDPOINTS } from "../constants/api";
import { Assistance, AssistanceStatus } from "../types/assistance.types";
import { mapWebTypeAide, toText, unwrap, unavailableMessage } from "../adapters/webBackendData";

const toAssistanceStatus = (statut: string): AssistanceStatus => {
  const s = statut.toLowerCase();
  if (s.includes("refuse")) return "REJETEE";
  if (s === "recue_par_membre") return "PAYEE";
  if (s.includes("accepte")) return "APPROUVEE";
  return "DEMANDEE";
};

/** Les aides réelles sont des `sorties` dont la raison correspond à un type d'aide. */
export const fetchAssistances = async (
  _params?: Record<string, any>
): Promise<Assistance[]> => {
  const [sortiesRes, typesRes] = await Promise.all([
    api.get(WEB_ENDPOINTS.sorties),
    api.get(WEB_ENDPOINTS.aidesParametres),
  ]);
  const sorties = unwrap(sortiesRes);
  const types = (unwrap(typesRes) || []).map(mapWebTypeAide);
  const typeNames: string[] = types.map((t: any) => String(t.name).toLowerCase());

  return (Array.isArray(sorties) ? sorties : [])
    .filter((s: any) => {
      const raison = String(s?.raison ?? "").toLowerCase();
      return typeNames.some((name) => raison.includes(name)) || raison.includes("aide");
    })
    .map((s: any) => {
      const raison = String(s?.raison ?? "");
      const type = types.find((t: any) => raison.toLowerCase().includes(String(t.name).toLowerCase()));
      const statut = String(s?.statut ?? "");
      return {
        id: toText(s?.id),
        description: raison,
        typeAssistanceId: type?.id ?? "",
        typeAssistanceName: type?.name ?? raison,
        typeAssistanceAmount: type?.amount ?? 0,
        memberId: toText(s?.membreId ?? s?.membre?.id),
        memberFullName: [s?.membre?.prenom, s?.membre?.nom].filter(Boolean).join(" "),
        sessionId: null,
        sessionName: "",
        amountMove: Number(s?.montant ?? 0),
        montant: Number(s?.montant ?? 0),
        createdAt: toText(s?.dateSortie),
        updatedAt: toText(s?.dateSortie),
        date_demande: toText(s?.dateSortie),
        date_paiement: null,
        statut: toAssistanceStatus(statut),
        statut_display: statut,
        justification: raison,
        notes: toText(s?.description),
      } as Assistance;
    });
};

/** POST /api/sorties/demande-aide — {membreId, typeAide}. */
export const createAssistance = async (payload: any): Promise<Assistance> => {
  let typeAide = payload?.typeAssistanceName || payload?.type_assistance || payload?.typeAide;
  if (!typeAide && payload?.typeAssistanceId) {
    const types = await fetchAssistanceTypes();
    const found = types.find((t: any) => String(t.id) === String(payload.typeAssistanceId));
    typeAide = found?.name;
  }
  if (!typeAide || !payload?.memberId || !payload?.membreId) {
    throw new Error(unavailableMessage);
  }
  const membreId = payload.membreId ?? payload.memberId;
  const response: any = await api.post(WEB_ENDPOINTS.demandeAide, {
    membreId: toText(membreId),
    typeAide: toText(typeAide),
  });
  const data = unwrap(response);
  return {
    ...data,
    id: toText(data?.id),
    memberId: toText(membreId),
    amountMove: Number(data?.montant ?? 0),
    montant: Number(data?.montant ?? 0),
    createdAt: toText(data?.dateSortie),
    statut: toAssistanceStatus(String(data?.statut ?? "")),
    statut_display: String(data?.statut ?? ""),
  } as Assistance;
};

export const updateAssistance = async (
  _id: string,
  _payload: Partial<Assistance>
): Promise<Assistance> => {
  throw new Error(unavailableMessage);
};

/** GET /api/aides-parametres (catalogue réel : deces, maladie, mariage). */
export const fetchAssistanceTypes = async (): Promise<any[]> => {
  const response: any = await api.get(WEB_ENDPOINTS.aidesParametres);
  const raw = unwrap(response);
  return (Array.isArray(raw) ? raw : []).map(mapWebTypeAide);
};

export const createAssistanceType = async (payload: {
  name: string;
  amount: number;
}): Promise<any> => {
  const response: any = await api.post(WEB_ENDPOINTS.aidesParametres, {
    typeAide: payload.name,
    montant: payload.amount,
  });
  return mapWebTypeAide(unwrap(response));
};

export const updateAssistanceType = async (
  id: string,
  updates: { nom?: string; montant?: number }
): Promise<any> => {
  const payload: Record<string, unknown> = {};
  if (updates.nom !== undefined) payload.typeAide = updates.nom;
  if (updates.montant !== undefined) payload.montant = updates.montant;
  const response: any = await api.put(
    `${WEB_ENDPOINTS.aidesParametres}/${toText(id)}`,
    payload
  );
  return mapWebTypeAide(unwrap(response));
};
