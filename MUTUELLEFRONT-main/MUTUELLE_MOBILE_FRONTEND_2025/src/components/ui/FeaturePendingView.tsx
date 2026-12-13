import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, SPACING, TYPOGRAPHY } from "../../constants/config";
import { Card } from "./Card";
import { StatusBadge } from "./StatusBadge";
import { EmptyState } from "./EmptyState";

export interface FeaturePendingViewProps {
  /** Sections prévues de l'écran (structure affichée, sans données). */
  sections: { title: string; icon: keyof typeof Ionicons.glyphMap }[];
  emptyTitle?: string;
}

/**
 * Structure d'un écran dont la route n'est pas encore inscrite au contrat API.
 * Aucune donnée n'est inventée, aucun appel n'est fait : on affiche la
 * structure prévue, l'état « En attente de contrat » et un état vide neutre.
 * La fonction est suivie dans docs/SIGNALEMENT_CHEF_DE_GROUPE.md.
 */
export const FeaturePendingView: React.FC<FeaturePendingViewProps> = ({
  sections,
  emptyTitle = "Aucune donnée publiée",
}) => (
  <View style={styles.container}>
    {sections.map((s) => (
      <Card key={s.title}>
        <View style={styles.row}>
          <Ionicons name={s.icon} size={20} color={COLORS.textSecondary} />
          <Text style={styles.title}>{s.title}</Text>
          <StatusBadge status="en_attente_contrat" />
        </View>
      </Card>
    ))}
    <EmptyState icon="document-text-outline" title={emptyTitle} />
  </View>
);

const styles = StyleSheet.create({
  container: { padding: SPACING.md },
  row: { flexDirection: "row", alignItems: "center", gap: SPACING.sm },
  title: { ...TYPOGRAPHY.bodyStrong, color: COLORS.text, flex: 1 },
});
