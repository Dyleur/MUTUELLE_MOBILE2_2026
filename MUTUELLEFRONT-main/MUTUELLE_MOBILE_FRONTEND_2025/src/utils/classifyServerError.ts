/**
 * Classification unique des erreurs serveur pour l'affichage.
 *
 * Lit l'objet rejeté par l'intercepteur `api/axiosInstance.ts` (inchangé) :
 *   { status, userFriendlyMessage, originalError, data, isBusinessError, businessErrors }
 * ainsi qu'une AxiosError brute ou une Error JS.
 *
 * Quatre catégories, affichées par `components/ui/ServerErrorView` :
 *   - invalid   : entrée invalide (400 de validation, erreurs de champ)
 *   - business  : refus métier (success:false, 409, 422, 400 avec message métier)
 *   - forbidden : droit insuffisant (401, 403, rôle en lecture seule)
 *   - outage    : panne (réseau, délai dépassé, 5xx)
 *
 * Aucune règle métier ici : uniquement de la présentation.
 */
import { getFriendlyMessageByStatus, sanitizeBackendMessage } from "./errorHandler";

export type ServerErrorKind = "invalid" | "business" | "forbidden" | "outage";

export interface ClassifiedError {
  kind: ServerErrorKind;
  status?: number;
  title: string;
  message: string;
  /** Erreurs de champ éventuelles (validation). */
  fieldErrors: string[];
  /** Une nouvelle tentative a-t-elle un sens ? */
  retryable: boolean;
}

export const ERROR_TITLES: Record<ServerErrorKind, string> = {
  invalid: "Entrée invalide",
  business: "Opération refusée",
  forbidden: "Droit insuffisant",
  outage: "Service injoignable",
};

const toFieldErrors = (raw: any): string[] => {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw
      .map((e) =>
        typeof e === "string"
          ? e
          : e?.defaultMessage || e?.message || (e?.field ? `${e.field} invalide` : null)
      )
      .filter(Boolean) as string[];
  }
  if (typeof raw === "object") {
    return Object.entries(raw).map(([field, msg]) =>
      `${field} : ${Array.isArray(msg) ? msg.join(", ") : String(msg)}`
    );
  }
  if (typeof raw === "string") return [raw];
  return [];
};

const build = (
  kind: ServerErrorKind,
  message: string,
  status?: number,
  fieldErrors: string[] = []
): ClassifiedError => ({
  kind,
  status,
  title: ERROR_TITLES[kind],
  message,
  fieldErrors,
  retryable: kind === "outage",
});

/** Erreur à afficher quand un rôle en lecture seule tente une action d'écriture. */
export const readOnlyError = (roleLabel?: string): ClassifiedError =>
  build(
    "forbidden",
    roleLabel
      ? `Le rôle « ${roleLabel} » consulte cet espace en lecture seule. Seule la Secrétaire Générale peut enregistrer des opérations.`
      : "Cet espace est en lecture seule pour votre rôle. Seule la Secrétaire Générale peut enregistrer des opérations."
  );

/** Erreur d'entrée invalide détectée côté interface (formulaire). */
export const invalidInputError = (message: string, fieldErrors: string[] = []): ClassifiedError =>
  build("invalid", message, undefined, fieldErrors);

/** Refus métier signalé côté interface (ex. pré-condition non remplie). */
export const businessError = (message: string): ClassifiedError => build("business", message);

export function classifyServerError(error: unknown): ClassifiedError {
  const err: any = error ?? {};

  // Déjà classée
  if (err && typeof err === "object" && "kind" in err && "fieldErrors" in err) {
    return err as ClassifiedError;
  }

  // AxiosError brute → on remonte sur la forme de l'intercepteur
  const status: number | undefined = err.status ?? err.response?.status;
  const data: any = err.data ?? err.response?.data;

  const rawMessage: string | undefined =
    err.userFriendlyMessage ||
    data?.message ||
    (typeof data === "string" ? data : undefined) ||
    err.message;

  // Panne : aucune réponse serveur (réseau / délai), ou 5xx
  const isNetwork =
    status === undefined &&
    (err.originalError !== undefined ||
      err.isAxiosError === true ||
      /network|timeout|délai|injoignable/i.test(String(err.message ?? err.userFriendlyMessage ?? "")));
  if (isNetwork) {
    return build(
      "outage",
      "Le serveur ne répond pas. Vérifiez la connexion puis réessayez."
    );
  }
  if (status !== undefined && status >= 500) {
    return build("outage", getFriendlyMessageByStatus(status), status);
  }

  // Droit insuffisant
  if (status === 401 || status === 403) {
    return build("forbidden", sanitizeBackendMessage(rawMessage, status), status);
  }

  // Refus métier explicite du backend
  if (err.isBusinessError === true || data?.success === false || status === 409 || status === 422) {
    return build(
      "business",
      sanitizeBackendMessage(rawMessage, status),
      status,
      toFieldErrors(err.businessErrors ?? data?.errors)
    );
  }

  // Entrée invalide (validation Spring : { errors: [...] } ou { error: "Bad Request" })
  if (status === 400) {
    const fieldErrors = toFieldErrors(data?.errors);
    const isValidation = fieldErrors.length > 0 || data?.error === "Bad Request";
    return build(
      isValidation ? "invalid" : "business",
      sanitizeBackendMessage(rawMessage, status),
      status,
      fieldErrors
    );
  }

  if (status === 404) {
    return build("business", getFriendlyMessageByStatus(404), 404);
  }

  // Erreur JS levée par un service (pré-condition côté client)
  return build("business", sanitizeBackendMessage(rawMessage, status), status);
}
