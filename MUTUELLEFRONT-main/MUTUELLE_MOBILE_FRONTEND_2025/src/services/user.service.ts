import api from "../api/axiosInstance";
import { WEB_ENDPOINTS } from "../constants/api";
import { User } from "../types/user.types";
import { mapWebMembre, unwrap } from "../adapters/webBackendData";

/** Les « utilisateurs » du backend réel sont les membres de /api/membres. */
export const fetchUsers = async (): Promise<User[]> => {
  const response: any = await api.get(WEB_ENDPOINTS.membres);
  const data = unwrap(response);
  return (Array.isArray(data) ? data : []).map((m) => mapWebMembre(m));
};

export const fetchUserById = async (id: string): Promise<User> => {
  const response: any = await api.get(WEB_ENDPOINTS.membreById(id));
  return mapWebMembre(unwrap(response));
};

/** Création d'un membre : mot de passe initial généré par le backend réel. */
export const createUser = async (user: Partial<User>): Promise<User> => {
  const payload: Record<string, unknown> = {
    nom: user.lastname ?? user.last_name,
    prenom: user.firstname ?? user.first_name,
    couriel: user.email,
    telephone: user.phone ?? user.telephone,
  };
  const response: any = await api.post(WEB_ENDPOINTS.membres, payload);
  return mapWebMembre(unwrap(response));
};
