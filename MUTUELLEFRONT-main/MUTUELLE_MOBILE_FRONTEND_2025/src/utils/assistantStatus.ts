/**
 * État de disponibilité de l'assistant conversationnel (L14), affiché
 * honnêtement : prêt, initialisation, erreur, ou clé de service non configurée.
 * L'assistant appelle le service Gemini côté client (hors contrat API commun).
 */
import { COLORS, GEMINI_CONFIG } from "../constants/config";

export type AssistantState = "pret" | "initialisation" | "erreur" | "non_configure";

export const isAssistantConfigured = (): boolean => !!GEMINI_CONFIG.API_KEY;

export function getAssistantStatus(opts: { isInitialized?: boolean; hasError?: boolean } = {}) {
  let state: AssistantState;
  if (!isAssistantConfigured()) state = "non_configure";
  else if (opts.hasError) state = "erreur";
  else if (opts.isInitialized) state = "pret";
  else state = "initialisation";

  const MAP: Record<AssistantState, { label: string; color: string }> = {
    pret: { label: "En ligne · prêt à vous aider", color: COLORS.success },
    initialisation: { label: "Initialisation…", color: COLORS.warning },
    erreur: { label: "Erreur de connexion au service", color: COLORS.error },
    non_configure: { label: "Clé de service non configurée", color: COLORS.greyDark },
  };
  return { state, ...MAP[state] };
}
