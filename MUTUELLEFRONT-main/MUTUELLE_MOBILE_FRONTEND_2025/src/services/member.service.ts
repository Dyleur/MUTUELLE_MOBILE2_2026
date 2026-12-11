import api from "../api/axiosInstance";
import { WEB_ENDPOINTS } from "../constants/api";
import { MembersApiResponse, Member } from "../types/member.types";
import { getStoredUser } from "./auth.service";
import {
  mapWebMembre,
  mapWebParametres,
  toText,
  unwrap,
  unavailableMessage,
} from "../adapters/webBackendData";

/** Paramètres généraux réels : nécessaires pour convertir les dettes en montants payés. */
const fetchFees = async () => {
  const response = await api.get(WEB_ENDPOINTS.parametres).catch(() => null);
  return response ? mapWebParametres(unwrap(response)) : null;
};

/** GET /api/membres — le backend web renvoie une liste nue, la pagination est locale. */
export const fetchMembers = async (
  params?: { page?: number; size?: number; statut?: string }
): Promise<MembersApiResponse> => {
  const [response, fees] = await Promise.all([
    api.get(WEB_ENDPOINTS.membres) as any,
    fetchFees(),
  ]);
  const raw = unwrap(response);
  const membres: any[] = Array.isArray(raw) ? raw : [];
  const mapped = membres.map((m) => mapWebMembre(m, fees));

  const page = params?.page ?? 0;
  const size = params?.size ?? 20;
  const statut = params?.statut;
  const filtered = statut
    ? mapped.filter((m) => String(m.etat ?? "").toLowerCase() === statut.toLowerCase())
    : mapped;

  return {
    success: true,
    message: "",
    data: filtered.slice(page * size, (page + 1) * size),
    code: 200,
    totalElements: filtered.length,
    totalPages: Math.ceil(filtered.length / size),
    currentPage: page,
    pageSize: size,
    timestamp: "",
  };
};

export const fetchAllMembers = async (): Promise<Member[]> => {
  const first = await fetchMembers({ page: 0, size: 1000 });
  return first.data;
};

export const fetchMemberById = async (id: string | number): Promise<Member> => {
  const [response, fees] = await Promise.all([
    api.get(WEB_ENDPOINTS.membreById(toText(id))) as any,
    fetchFees(),
  ]);
  return mapWebMembre(unwrap(response), fees);
};

/** `/api/members/me` n'existe pas : on utilise l'id réel du membre connecté. */
export const fetchMemberByUserId = async (_id?: string): Promise<Member> => {
  const user = await getStoredUser();
  if (!user || user.is_administrateur || !user.id) {
    throw new Error(unavailableMessage);
  }
  return fetchMemberById(String(user.id));
};

/** Historique d'appel : conserve l'enveloppe { data } attendue par les écrans. */
export const fetchMemberFullData = async (id: string | number): Promise<{ data: Member; epargneHistory: any[] }> => {
  const [member, epRaw] = await Promise.all([
    fetchMemberById(id),
    api.get(WEB_ENDPOINTS.versements, { params: { raison: "epargne", membreId: String(id) } }).catch(() => null),
  ]);
  const epData = epRaw?.data ?? epRaw?.versements ?? epRaw ?? [];
  const epHistory = Array.isArray(epData) ? epData : [];
  return {
    data: member,
    epargneHistory: epHistory,
  };
};

/** Le endpoint PUT exige l'entité `Membre` complète (@Valid) : on part toujours de l'état réel. */
export const fetchRawMembre = async (id: string): Promise<any> => {
  const response: any = await api.get(WEB_ENDPOINTS.membreById(id));
  return unwrap(response);
};

const fullMembrePayload = (current: any, updates: Record<string, unknown>): any => ({
  ...current,
  ...updates,
});

/** POST /api/membres — le mot de passe initial est généré par le backend réel. */
export const createFullMember = async (
  data: {
    username?: string;
    email: string;
    firstname: string;
    lastname: string;
    phone: string;
    password?: string;
    photo_profil?: string | null;
    registrationAmount?: number;
  },
  _accessToken?: string
): Promise<any> => {
  const payload = {
    nom: data.lastname,
    prenom: data.firstname,
    couriel: data.email,
    telephone: data.phone,
    photo: data.photo_profil ?? undefined,
    inscriptionPayee: false,
  };
  const response: any = await api.post(WEB_ENDPOINTS.membres, payload);
  const fees = await fetchFees();
  const created = unwrap(response);

  // Note : le backend crée le membre avec `detteInscription = 0` et
  // `PUT /api/membres/{id}` ne met à jour que nom/prénom/courriel/téléphone/photo.
  // Il n'existe donc aucun endpoint permettant d'ouvrir une dette d'inscription :
  // `/api/versements/inscription` répond « déjà soldée » pour un nouveau membre.
  // Aucune valeur n'est inventée pour contourner cette limite réelle.
  return mapWebMembre(created, fees);
};

/** POST /api/versements/inscription — pas de session dans la base réelle. */
export const addInscriptionPayment = async (
  memberId: string | number,
  _sessionId: unknown,
  amount: number,
  _accessToken?: string
): Promise<any> => {
  const response: any = await api.post(WEB_ENDPOINTS.versementInscription, {
    membreId: toText(memberId),
    montant: amount,
  });
  return unwrap(response);
};

/** PUT /api/membres/{id} — champs réellement modifiables par cet endpoint. */
export const updateMemberBasicInfo = async (
  data: { firstname?: string; lastname?: string; phone?: string; id?: string | number }
): Promise<any> => {
  const stored = await getStoredUser();
  const id = data.id ?? stored?.id;
  if (!id || (stored?.is_administrateur && !data.id)) {
    throw new Error(unavailableMessage);
  }
  const payload: Record<string, unknown> = {};
  if (data.firstname !== undefined) payload.prenom = data.firstname;
  if (data.lastname !== undefined) payload.nom = data.lastname;
  if (data.phone !== undefined) payload.telephone = data.phone;
  const current = await fetchRawMembre(toText(id));
  const response: any = await api.put(
    WEB_ENDPOINTS.membreById(toText(id)),
    fullMembrePayload(current, payload)
  );
  return mapWebMembre(unwrap(response));
};

/** POST /api/membres/{id}/modifier-mot-de-passe. */
export const updateMemberPassword = async (data: {
  currentPassword: string;
  newPassword: string;
  confirmNewPassword?: string;
}): Promise<any> => {
  const stored = await getStoredUser();
  if (!stored?.id || stored.is_administrateur) throw new Error(unavailableMessage);
  const response: any = await api.post(WEB_ENDPOINTS.modifierMotDePasse(String(stored.id)), {
    ancienMotDePasse: data.currentPassword || undefined,
    nouveauMotDePasse: data.newPassword,
  });
  return unwrap(response);
};

/** Aucun endpoint email/PIN dédié dans le backend web réel. */
export const updateMemberEmail = async (_data: {
  newEmail: string;
  password: string;
}): Promise<any> => {
  throw new Error(unavailableMessage);
};

export const updateMemberPin = async (_data: {
  oldPin: string;
  newPin: string;
}): Promise<any> => {
  throw new Error(unavailableMessage);
};
