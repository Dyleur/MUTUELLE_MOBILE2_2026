import React, { useCallback, useRef, useState } from "react";
import { ServerErrorView } from "./ServerErrorView";
import { businessError, invalidInputError, readOnlyError } from "../../errors/classifyServerError";

/** Branche l'erreur unique dans un écran : showError / showInvalid / showBusiness / showReadOnly + {errorElement}. */
export function useServerError() {
  const [state, setState] = useState<{ error: unknown; title?: string } | null>(null);
  const retryRef = useRef<(() => void) | undefined>(undefined);
  const open = useCallback((error: unknown, title?: string, retry?: () => void) => { retryRef.current = retry; setState({ error, title }); }, []);
  const showError = useCallback((e: unknown, title?: string, retry?: () => void) => open(e, title, retry), [open]);
  const showInvalid = useCallback((m: string, title?: string) => open(invalidInputError(m), title), [open]);
  const showBusiness = useCallback((m: string, title?: string) => open(businessError(m), title), [open]);
  const showReadOnly = useCallback((role?: string) => open(readOnlyError(role), "Mode consultation"), [open]);
  const clear = useCallback(() => setState(null), []);
  const retry = retryRef.current;
  const errorElement = (
    <ServerErrorView mode="modal" visible={!!state} error={state?.error} title={state?.title} onClose={clear}
      onRetry={retry ? () => { setState(null); retry(); } : undefined} />
  );
  return { showError, showInvalid, showBusiness, showReadOnly, clearError: clear, errorElement };
}
