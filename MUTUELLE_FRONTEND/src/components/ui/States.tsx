import React from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { COLORS, TYPOGRAPHY } from "../../theme/tokens";
import { Icon, IconName } from "./Icon";
import { ServerErrorView } from "./ServerErrorView";

export const Loader: React.FC<{ label?: string; full?: boolean }> = ({ label = "Chargement…", full }) => (
  <View style={[styles.loader, full && styles.full]} accessibilityLabel={label}>
    <ActivityIndicator color={COLORS.primary} />
    <Text style={styles.loaderText}>{label}</Text>
  </View>
);

/** .empty-state du design. */
export const EmptyState: React.FC<{ title: string; message?: string; icon?: IconName }> = ({ title, message, icon = "inbox" }) => (
  <View style={styles.empty}>
    <Icon name={icon} size={26} color={COLORS.mutedForeground} />
    <Text style={styles.emptyTitle}>{title}</Text>
    {message ? <Text style={styles.emptyMsg}>{message}</Text> : null}
  </View>
);

/** Chargement → erreur → vide → contenu. */
export const AsyncContent: React.FC<{
  isLoading: boolean; error?: unknown; isEmpty?: boolean; onRetry?: () => void;
  emptyTitle?: string; emptyMessage?: string; loadingLabel?: string; children: React.ReactNode;
}> = ({ isLoading, error, isEmpty, onRetry, emptyTitle = "Aucun élément", emptyMessage, loadingLabel, children }) => {
  if (isLoading) return <Loader label={loadingLabel} />;
  if (error) return <ServerErrorView error={error} mode="block" onRetry={onRetry} />;
  if (isEmpty) return <EmptyState title={emptyTitle} message={emptyMessage} />;
  return <>{children}</>;
};

const styles = StyleSheet.create({
  loader: { alignItems: "center", justifyContent: "center", paddingVertical: 32, gap: 10 },
  full: { flex: 1, backgroundColor: COLORS.background },
  loaderText: { ...TYPOGRAPHY.small, color: COLORS.mutedForeground },
  empty: { alignItems: "center", paddingVertical: 32, paddingHorizontal: 16, gap: 6 },
  emptyTitle: { ...TYPOGRAPHY.bodyMedium, color: COLORS.foreground, textAlign: "center" },
  emptyMsg: { ...TYPOGRAPHY.small, color: COLORS.mutedForeground, textAlign: "center" },
});
