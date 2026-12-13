import React from "react";
import { View, ScrollView, StyleSheet } from "react-native";
import { useRoute } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, SPACING } from "../constants/config";
import { ScreenHeader, StatusBadge, FeaturePendingView } from "./ui";
import { getContractStatus, getFeature } from "../navigation/featureRegistry";
import { useResponsive } from "../hooks/useResponsive";

interface Props {
  featureKey: string;
  title?: string;
  subtitle?: string;
  /** Sections prévues, affichées tant que la route n'est pas au contrat. */
  pendingSections: { title: string; icon: keyof typeof Ionicons.glyphMap }[];
  /** Contenu réel, rendu dès que la fonction est publiée au contrat. */
  children?: React.ReactNode;
}

/**
 * Coquille commune des écrans « fonction du périmètre » :
 * en-tête homogène + badge de statut contractuel + corps.
 * Le bouton retour apparaît quand l'écran est empilé, pas quand il est un onglet.
 */
export default function FeatureScreenShell({ featureKey, title, subtitle, pendingSections, children }: Props) {
  const route = useRoute<any>();
  const asTab = !!route.params?.asTab;
  const feature = getFeature(featureKey);
  const status = getContractStatus(feature);
  const { contentMaxWidth } = useResponsive();

  return (
    <View style={styles.container}>
      <ScreenHeader
        title={title || feature.label}
        subtitle={subtitle || feature.description}
        icon={feature.icon}
        variant={asTab ? "tab" : "stack"}
        badge={status === "en_attente_contrat" ? <StatusBadge status="en_attente_contrat" size="md" /> : null}
      />
      <ScrollView contentContainerStyle={[styles.content, contentMaxWidth ? { maxWidth: contentMaxWidth, alignSelf: "center", width: "100%" } : null]}>
        {status === "en_attente_contrat" || !children ? (
          <FeaturePendingView sections={pendingSections} />
        ) : (
          children
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.surface },
  content: { paddingBottom: 120 + SPACING.lg },
});
