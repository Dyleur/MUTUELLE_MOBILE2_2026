import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { COLORS, RADIUS, TYPOGRAPHY } from "../../theme/tokens";
import { ClassifiedError, ServerErrorKind, classifyServerError } from "../../errors/classifyServerError";
import { Button } from "./Button";
import { Icon, IconName } from "./Icon";
import { Modal } from "./Modal";

const KIND: Record<ServerErrorKind, { icon: IconName; color: string; bg: string }> = {
  invalid: { icon: "edit-3", color: COLORS.peachInk, bg: COLORS.warningBg },
  business: { icon: "x-circle", color: COLORS.destructive, bg: COLORS.destructiveBg },
  forbidden: { icon: "lock", color: COLORS.lavenderInk, bg: COLORS.lavender },
  outage: { icon: "cloud-off", color: COLORS.mutedForeground, bg: COLORS.muted },
};

export interface ServerErrorViewProps {
  error: unknown;
  mode?: "inline" | "block" | "modal";
  title?: string;
  onRetry?: () => void;
  onClose?: () => void;
  visible?: boolean;
}

/** Composant UNIQUE d'erreur : entrée invalide, refus métier, droit insuffisant, panne (« Réessayer » pour la panne). */
export const ServerErrorView: React.FC<ServerErrorViewProps> = ({ error, mode = "block", title, onRetry, onClose, visible = true }) => {
  if (!error) return null;
  const e: ClassifiedError = classifyServerError(error);
  const k = KIND[e.kind];
  const retry = !!onRetry && e.retryable;
  const heading = title ?? e.title;
  const details = e.fieldErrors.map((f) => <Text key={f} style={styles.detail}>• {f}</Text>);

  if (mode === "inline") {
    return (
      <View style={[styles.inline, { backgroundColor: k.bg }]} accessibilityRole="alert">
        <Icon name={k.icon} size={17} color={k.color} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.inlineTitle, { color: k.color }]}>{heading}</Text>
          <Text style={styles.detail}>{e.message}</Text>
          {details}
        </View>
        {retry ? <Button title="Réessayer" size="sm" variant="ghost" onPress={onRetry!} /> : null}
      </View>
    );
  }
  const body = (
    <View style={styles.block} accessibilityRole="alert">
      <View style={[styles.circle, { backgroundColor: k.bg }]}><Icon name={k.icon} size={28} color={k.color} /></View>
      <Text style={styles.blockTitle}>{heading}</Text>
      <Text style={styles.blockMsg}>{e.message}</Text>
      {details}
      {retry || (mode === "modal" && onClose) ? (
        <View style={styles.actions}>
          {mode === "modal" && onClose ? <Button title="Fermer" variant="secondary" onPress={onClose} style={{ flex: 1 }} /> : null}
          {retry ? <Button title="Réessayer" icon="refresh-cw" onPress={onRetry!} style={{ flex: 1 }} /> : null}
        </View>
      ) : null}
    </View>
  );
  if (mode === "modal") return <Modal visible={visible} title={e.title} onClose={onClose ?? (() => {})}>{body}</Modal>;
  return body;
};

const styles = StyleSheet.create({
  inline: { flexDirection: "row", gap: 10, padding: 12, borderRadius: RADIUS.md, marginTop: 14, alignItems: "flex-start" },
  inlineTitle: { ...TYPOGRAPHY.smallMedium },
  detail: { ...TYPOGRAPHY.small, color: COLORS.foreground },
  block: { alignItems: "center", paddingVertical: 24, paddingHorizontal: 12 },
  circle: { width: 60, height: 60, borderRadius: 30, alignItems: "center", justifyContent: "center", marginBottom: 12 },
  blockTitle: { ...TYPOGRAPHY.h2, textAlign: "center" },
  blockMsg: { ...TYPOGRAPHY.body, color: COLORS.mutedForeground, textAlign: "center", marginTop: 6 },
  actions: { flexDirection: "row", gap: 10, marginTop: 18, alignSelf: "stretch" },
});
