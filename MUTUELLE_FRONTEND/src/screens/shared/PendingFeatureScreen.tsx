import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Icon, Panel, PendingContractBadge, ScreenHeader } from "../../components/ui";
import { Page } from "../../components/layout/Page";
import { COLORS, TONES, TYPOGRAPHY } from "../../theme/tokens";
import type { Feature } from "../../navigation/featureRegistry";

/**
 * Fonction pas encore servie par le backend (sessions, renflouement) :
 * l'utilisateur voit uniquement le badge « En attente de contrat », sans détail technique
 * (les routes attendues sont documentées dans docs/CONTRAT_FRONTEND.md, pas à l'écran).
 */
export default function PendingFeatureScreen({ feature, breadcrumb }: { feature: Feature; breadcrumb: string[] }) {
  const tone = TONES[feature.tone];
  return (
    <Page>
      <ScreenHeader variant="stack" breadcrumb={breadcrumb} title={feature.label} subtitle={feature.description} />
      <Panel>
        <View style={styles.body}>
          <View style={[styles.icon, { backgroundColor: tone.bg }]}><Icon name={feature.icon} size={26} color={tone.ink} /></View>
          <PendingContractBadge />
          <Text style={styles.text}>Cette fonction sera bientôt disponible dans l'application.</Text>
        </View>
      </Panel>
    </Page>
  );
}

const styles = StyleSheet.create({
  body: { alignItems: "center", paddingHorizontal: 21, paddingVertical: 36, gap: 14 },
  icon: { width: 60, height: 60, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  text: { ...TYPOGRAPHY.body, color: COLORS.mutedForeground, textAlign: "center" },
});
