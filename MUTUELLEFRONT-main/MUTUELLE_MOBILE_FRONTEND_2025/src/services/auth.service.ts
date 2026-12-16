import AsyncStorage from "@react-native-async-storage/async-storage";
import api from "../api/axiosInstance";
import { API_ENDPOINTS, WEB_ENDPOINTS } from "../constants/api";
import { ASYNC_STORAGE_KEYS } from "../constants/config";
import {
  AccountKind,
  mapWebLoginDataToUser,
  mapMembreToUser,
  unavailableError,
} from "../adapters/webBackendAuth";
import { User } from "../types/user.types";

interface AuthTokens {
  access: string;
  refresh: string;
}

/** Déconnecte l'utilisateur localement; les jetons d'accès sont renouvelables. */
export const logout = async () => {
  await AsyncStorage.multiRemove([
    ASYNC_STORAGE_KEYS.accessToken,
    ASYNC_STORAGE_KEYS.refreshToken,
    ASYNC_STORAGE_KEYS.currentUser,
    ASYNC_STORAGE_KEYS.appContext,
  ]);
};

/**
 * Connexion au backend web réel.
 * - membre      -> POST /api/auth/login-membre
 * - administration -> POST /api/auth/login-administration
 * Le corps est { login, password } et la réponse { success, message, data }.
 * Le backend émet un jeton d'accès et un jeton de renouvellement signés.
 */
export const login = async (
  identifier: string,
  password: string,
  kind: AccountKind = "membre"
): Promise<{ tokens: AuthTokens; user: User }> => {
  const endpoint =
    kind === "administration"
      ? API_ENDPOINTS.loginAdministration
      : API_ENDPOINTS.loginMembre;

  const response: any = await api.post(endpoint, {
    login: identifier,
    password,
  });

  const payload = response?.data ?? response;
  if (payload?.success === false) {
    throw {
      status: 401,
      userFriendlyMessage: payload.message || "Identifiant ou mot de passe incorrect",
      data: payload,
    };
  }

  const data = payload?.data ?? payload;
  if (!data || typeof data !== "object") {
    throw new Error("Réponse de connexion inattendue du backend réel");
  }

  const user = mapWebLoginDataToUser(data, kind);
  if (!user.id) {
    throw new Error("Identifiant utilisateur absent de la réponse du backend réel");
  }
  const accessToken = String(payload?.accessToken ?? "");
  if (!accessToken) throw new Error("Le backend n'a pas fourni de jeton d'accès.");
  const refresh = String(payload?.refreshToken ?? "");
  if (!refresh) throw new Error("Le backend n'a pas fourni de jeton de renouvellement.");

  // Nettoyage des anciens jetons d'accès s'ils existent encore sur l'appareil.
  await AsyncStorage.multiRemove([
    ASYNC_STORAGE_KEYS.accessToken,
    ASYNC_STORAGE_KEYS.refreshToken,
  ]);
  await AsyncStorage.multiSet([
    [ASYNC_STORAGE_KEYS.accessToken, accessToken],
    [ASYNC_STORAGE_KEYS.refreshToken, refresh],
    [ASYNC_STORAGE_KEYS.currentUser, JSON.stringify(user)],
  ]);
  return { tokens: { access: accessToken, refresh }, user };
};

/** Renouvelle les jetons auprès du backend et conserve la rotation du refresh token. */
export const refreshToken = async (refresh: string): Promise<AuthTokens> => {
  const response: any = await api.post(API_ENDPOINTS.refresh, { refreshToken: refresh });
  const payload = response?.data ?? response;
  const access = String(payload?.accessToken ?? "");
  const rotatedRefresh = String(payload?.refreshToken ?? refresh);
  if (!access || !rotatedRefresh) {
    throw new Error("Réponse de renouvellement des jetons inattendue.");
  }
  await AsyncStorage.multiSet([
    [ASYNC_STORAGE_KEYS.accessToken, access],
    [ASYNC_STORAGE_KEYS.refreshToken, rotatedRefresh],
  ]);
  return { access, refresh: rotatedRefresh };
};

export const getStoredUser = async (): Promise<User | null> => {
  try {
    const userStr = await AsyncStorage.getItem(ASYNC_STORAGE_KEYS.currentUser);
    if (!userStr) return null;
    return JSON.parse(userStr) as User;
  } catch (error) {
    console.error("Erreur lecture utilisateur stocké:", error);
    return null;
  }
};

export const getStoredRefreshToken = async (): Promise<string | null> =>
  AsyncStorage.getItem(ASYNC_STORAGE_KEYS.refreshToken);

/** Mise à jour du profil réel via PUT /api/membres/{id}. */
export const updateProfile = async (updates: Partial<User>): Promise<User> => {
  const stored = await getStoredUser();
  if (!stored || stored.is_administrateur || !stored.id) {
    throw unavailableError();
  }

  const payload: Record<string, unknown> = {};
  if (updates.first_name !== undefined) payload.prenom = updates.first_name;
  if (updates.last_name !== undefined) payload.nom = updates.last_name;
  if (updates.email !== undefined) payload.couriel = updates.email;
  if (updates.telephone !== undefined) payload.telephone = updates.telephone;
  if (updates.avatar !== undefined) payload.photo = updates.avatar;

  if (Object.keys(payload).length === 0) return stored;

  // PUT /api/membres/{id} valide l'entité complète (@Valid) : on lit l'état réel
  // puis on n'applique que les champs demandés.
  const currentRes: any = await api.get(WEB_ENDPOINTS.membreById(String(stored.id)));
  const current = currentRes?.data ?? currentRes;
  const response: any = await api.put(WEB_ENDPOINTS.membreById(String(stored.id)), {
    ...(current?.data ?? current),
    ...payload,
  });
  const data = response?.data ?? response;
  const updated = mapMembreToUser(data?.data ?? data);
  await AsyncStorage.setItem(ASYNC_STORAGE_KEYS.currentUser, JSON.stringify(updated));
  return updated;
};

/** Mot de passe réel via POST /api/membres/{id}/modifier-mot-de-passe. */
export const changePassword = async (
  old_password: string,
  new_password: string,
  _new_password_confirm: string
): Promise<void> => {
  const stored = await getStoredUser();
  if (!stored || stored.is_administrateur || !stored.id) {
    throw unavailableError();
  }

  await api.post(WEB_ENDPOINTS.modifierMotDePasse(String(stored.id)), {
    ancienMotDePasse: old_password || undefined,
    nouveauMotDePasse: new_password,
  });
};
