import { unavailableMessage } from "../adapters/webBackendData";

/**
 * Le backend web réel n'expose pas d'endpoint d'enregistrement de token push.
 * Aucun token n'est généré ni envoyé : cette fonction est volontairement neutre.
 */
export async function registerForPushNotificationsAsync(
  _previewToken?: string
): Promise<null> {
  return null;
}

export const pushNotificationsUnavailableMessage = unavailableMessage;
