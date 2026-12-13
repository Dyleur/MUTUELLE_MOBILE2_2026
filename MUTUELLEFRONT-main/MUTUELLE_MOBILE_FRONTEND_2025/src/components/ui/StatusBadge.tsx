import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, SPACING, BORDER_RADIUS, TYPOGRAPHY } from "../../constants/config";

export type BadgeStatus =
  | "publiee"
  | "en_attente_contrat"
  | "lecture_seule"
  | "ecriture"
  | "succes"
  | "refus"
  | "en_attente"
  | "info";

const CONFIG: Record<BadgeStatus, { label: string; color: string; icon: keyof typeof Ionicons.glyphMap }> = {
  publiee: { label: "Disponible", color: COLORS.success, icon: "checkmark-circle" },
  en_attente_contrat: { label: "En attente de contrat", color: COLORS.warning, icon: "document-text-outline" },
  lecture_seule: { label: "Lecture seule", color: COLORS.warning, icon: "eye-outline" },
  ecriture: { label: "Écriture autorisée", color: COLORS.success, icon: "create-outline" },
  succes: { label: "Validé", color: COLORS.success, icon: "checkmark-done" },
  refus: { label: "Refusé", color: COLORS.error, icon: "close-circle" },
  en_attente: { label: "En attente", color: COLORS.statusOrange, icon: "time-outline" },
  info: { label: "Information", color: COLORS.info, icon: "information-circle-outline" },
};

export interface StatusBadgeProps {
  status: BadgeStatus;
  /** Remplace le libellé par défaut. */
  label?: string;
  size?: "sm" | "md";
}

/** Badge d'état commun (contrat, droits, statut d'opération). */
export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, label, size = "sm" }) => {
  const c = CONFIG[status];
  return (
    <View
      style={[styles.badge, size === "md" && styles.md, { backgroundColor: `${c.color}1A`, borderColor: `${c.color}55` }]}
      accessibilityRole="text"
      accessibilityLabel={label || c.label}
    >
      <Ionicons name={c.icon} size={size === "md" ? 14 : 12} color={c.color} />
      <Text style={[styles.text, size === "md" && styles.textMd, { color: c.color }]}>{label || c.label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 4,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.full,
    borderWidth: 1,
  },
  md: { paddingHorizontal: SPACING.sm + 4, paddingVertical: SPACING.xs },
  text: { ...TYPOGRAPHY.label, fontSize: 11 },
  textMd: { fontSize: 12 },
});
