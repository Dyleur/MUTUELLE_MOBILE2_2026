import axios, { AxiosError } from "axios";
import { ROUTES, RouteKey, buildPath, isServed } from "./contract";

/**
 * Client HTTP unique du frontend A.
 *
 * - URL de base : EXPO_PUBLIC_API_BASE_URL (contrat §3), jamais d'URL écrite dans un écran.
 *   Vide (développement local) → http://localhost:8080 ; en ligne (Vercel) → URL du backend Render,
 *   intégrée au moment de la construction du site.
 * - Preuve d'identité : en-tête Authorization: Bearer <jeton> (contrat §4), fourni par la
 *   session (src/session). Tant que le backend ne délivre pas de jeton, aucun en-tête n'est envoyé.
 * - Seules les routes du contrat sont appelables, via `callRoute`.
 */

/** Adresse utilisée quand la variable est vide (développement local). */
export const DEFAULT_API_BASE_URL = "http://localhost:8080";

export const API_BASE_URL = (process.env.EXPO_PUBLIC_API_BASE_URL?.trim() || DEFAULT_API_BASE_URL).replace(/\/+$/, "");

const http = axios.create({
  baseURL: API_BASE_URL,
  // 60 s : sur l'offre gratuite de Render, le backend se met en veille et met jusqu'à une minute à se réveiller.
  timeout: 60000,
  headers: { "Content-Type": "application/json", Accept: "application/json" },
});

let tokenProvider: () => string | null | undefined = () => null;
let onUnauthorized: () => void = () => {};

/** Branché par la session : fournit le jeton courant et la réaction à un 401. */
export function configureAuth(options: { getToken: () => string | null | undefined; onUnauthorized: () => void }) {
  tokenProvider = options.getToken;
  onUnauthorized = options.onUnauthorized;
}

http.interceptors.request.use((config) => {
  const token = tokenProvider();
  if (token) {
    config.headers = config.headers ?? {};
    (config.headers as Record<string, string>).Authorization = `Bearer ${token}`;
  }
  return config;
});

/** Erreur normalisée transmise aux écrans puis à classifyServerError. */
export interface ApiError {
  status?: number;
  data?: unknown;
  network?: boolean;
  timeout?: boolean;
  message: string;
}

http.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const normalized: ApiError = {
      status: error.response?.status,
      data: error.response?.data,
      network: !error.response,
      timeout: error.code === "ECONNABORTED",
      message: error.message,
    };
    if (normalized.status === 401) onUnauthorized();
    return Promise.reject(normalized);
  }
);

export class RouteNotPublishedError extends Error {
  constructor(public readonly route: RouteKey) {
    super(`La route ${ROUTES[route].method} ${ROUTES[route].path} n'est pas encore servie par le backend.`);
  }
}

interface CallOptions {
  params?: Record<string, string | number>;
  query?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
}

/** Appelle une route du contrat. Refuse toute route « N » non publiée. */
export async function callRoute<T = unknown>(key: RouteKey, options: CallOptions = {}): Promise<T> {
  if (!isServed(key)) throw new RouteNotPublishedError(key);
  const route = ROUTES[key];
  const response = await http.request<T>({
    method: route.method,
    url: buildPath(key, options.params),
    params: options.query,
    data: options.body,
  });
  return response.data;
}

/** URL absolue d'une route servie (ex. export d'un bilan ouvert dans le navigateur). */
export function absoluteUrl(key: RouteKey, params: Record<string, string | number> = {}): string {
  return `${API_BASE_URL}${buildPath(key, params)}`;
}
