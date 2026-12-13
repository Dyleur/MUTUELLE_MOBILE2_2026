import React from "react";
import { Loader } from "./Loader";
import { ServerErrorView } from "./ServerErrorView";
import { EmptyState } from "./EmptyState";

export interface AsyncContentProps {
  isLoading?: boolean;
  /** Erreur brute de la requête (react-query `error`), ou `true` si seule l'info booléenne est connue. */
  error?: unknown;
  isEmpty?: boolean;
  onRetry?: () => void;
  loadingLabel?: string;
  errorTitle?: string;
  emptyTitle?: string;
  emptyMessage?: string;
  emptyIcon?: string;
  children: React.ReactNode;
}

/**
 * États cohérents d'un contenu asynchrone :
 * chargement → erreur → vide → succès (enfants).
 */
export const AsyncContent: React.FC<AsyncContentProps> = ({
  isLoading,
  error,
  isEmpty,
  onRetry,
  loadingLabel,
  errorTitle = "Chargement impossible",
  emptyTitle = "Aucun élément",
  emptyMessage,
  emptyIcon,
  children,
}) => {
  if (isLoading) return <Loader label={loadingLabel} fullScreen />;
  if (error) {
    return <ServerErrorView error={error === true ? { status: 500 } : error} mode="block" title={errorTitle} onRetry={onRetry} />;
  }
  if (isEmpty) return <EmptyState icon={emptyIcon} title={emptyTitle} message={emptyMessage} />;
  return <>{children}</>;
};
