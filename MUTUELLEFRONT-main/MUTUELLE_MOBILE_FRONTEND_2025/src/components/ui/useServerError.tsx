import React, { useCallback, useRef, useState } from "react";
import { ServerErrorView } from "./ServerErrorView";
import {
  businessError,
  invalidInputError,
  readOnlyError,
} from "../../utils/classifyServerError";

/**
 * Branche le composant d'erreur UNIQUE (`ServerErrorView mode="modal"`) dans un écran,
 * selon le schéma de l'écran pilote SavingsScreen.
 *
 *   const { showError, showInvalid, showBusiness, showReadOnly, errorElement } = useServerError();
 *
 *   showError(err, "Paiement impossible", retry?) → erreur rejetée par l'API (catch / onError)
 *   showInvalid("Montant invalide")               → entrée invalide (formulaire)
 *   showBusiness("Aucune session en cours")       → refus métier (pré-condition existante)
 *   showReadOnly(getRoleLabel(role))              → droit insuffisant (lecture seule)
 *
 *   return (<>…{errorElement}</>);                 // rendu une seule fois dans le JSX
 *
 * Présentation uniquement : aucune règle métier, aucun appel réseau.
 * Le bouton « Réessayer » n'apparaît que pour une panne (catégorie `outage`) et si `retry` est fourni.
 */
interface OpError {
  error: unknown;
  title?: string;
}

export function useServerError() {
  const [opError, setOpError] = useState<OpError | null>(null);
  const retryRef = useRef<(() => void) | undefined>(undefined);

  const showError = useCallback((error: unknown, title?: string, retry?: () => void) => {
    retryRef.current = retry;
    setOpError({ error, title });
  }, []);

  const showInvalid = useCallback(
    (message: string, title?: string, fieldErrors: string[] = []) => {
      retryRef.current = undefined;
      setOpError({ error: invalidInputError(message, fieldErrors), title });
    },
    []
  );

  const showBusiness = useCallback((message: string, title?: string) => {
    retryRef.current = undefined;
    setOpError({ error: businessError(message), title });
  }, []);

  const showReadOnly = useCallback((roleLabel?: string, title = "Mode consultation") => {
    retryRef.current = undefined;
    setOpError({ error: readOnlyError(roleLabel), title });
  }, []);

  const clearError = useCallback(() => setOpError(null), []);

  const errorElement = (
    <ServerErrorView
      mode="modal"
      visible={!!opError}
      error={opError?.error}
      title={opError?.title}
      onClose={clearError}
      onRetry={
        retryRef.current
          ? () => {
              const retry = retryRef.current;
              setOpError(null);
              retry?.();
            }
          : undefined
      }
    />
  );

  return {
    showError,
    showInvalid,
    showBusiness,
    showReadOnly,
    clearError,
    hasError: !!opError,
    errorElement,
  };
}
