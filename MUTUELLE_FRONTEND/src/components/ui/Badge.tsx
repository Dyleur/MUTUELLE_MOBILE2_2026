import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { COLORS, FONTS, RADIUS } from "../../theme/tokens";

export type BadgeTone = "good" | "warning" | "neutral" | "inactive" | "info";

const T: Record<BadgeTone, { bg: string; fg: string }> = {
  good: { bg: COLORS.mint, fg: COLORS.primary },
  warning: { bg: COLORS.warningBg, fg: COLORS.peachInk },
  neutral: { bg: COLORS.muted, fg: COLORS.mutedForeground },
  inactive: { bg: COLORS.inactiveBg, fg: COLORS.inactive },
  info: { bg: COLORS.blue, fg: COLORS.blueInk },
};

/** .badge du design : petite étiquette, point coloré pour « good ». */
export const Badge: React.FC<{ label: string; tone?: BadgeTone }> = ({ label, tone = "neutral" }) => (
  <View style={[styles.badge, { backgroundColor: T[tone].bg }]}>
    {tone === "good" ? <View style={[styles.dot, { backgroundColor: T[tone].fg }]} /> : null}
    <Text style={[styles.text, { color: T[tone].fg }]} numberOfLines={1}>{label}</Text>
  </View>
);

/** Tons usuels selon les valeurs renvoyées par le serveur (affichage seulement). */
export const toneForEtat = (etat?: string | null): BadgeTone => {
  const e = (etat ?? "").toLowerCase();
  if (e.includes("inactif")) return "inactive";
  if (e.startsWith("non") || e.includes("insolvable")) return "warning";
  if (e.includes("a jour") || e.includes("à jour") || e.includes("en r")) return "good";
  return "neutral";
};

/** Badge des fonctions dont la route n'est pas encore servie (aucun texte d'indisponibilité). */
export const PendingContractBadge: React.FC = () => <Badge label="En attente de contrat" tone="warning" />;

const styles = StyleSheet.create({
  badge: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 5, borderRadius: RADIUS.sm - 1, paddingHorizontal: 7, paddingVertical: 4 },
  dot: { width: 5, height: 5, borderRadius: 3 },
  text: { fontFamily: FONTS.medium, fontSize: 11 },
});
