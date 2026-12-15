import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { InfoBox, Panel, PanelHeading, PendingContractBadge, ScreenHeader } from "../../components/ui";
import { Page } from "../../components/layout/Page";
import { COLORS, FONTS, TYPOGRAPHY } from "../../theme/tokens";
import { ROUTES, isServed } from "../../api/contract";
import type { Feature } from "../../navigation/featureRegistry";

/**
 * Fonction dont les routes ne sont pas servies par le backend connecté (sessions, renflouement) :
 * badge « En attente de contrat », routes attendues, aucun appel réseau, aucun texte d'excuse.
 */
export default function PendingFeatureScreen({ feature, breadcrumb }: { feature: Feature; breadcrumb: string[] }) {
  return (
    <Page>
      <ScreenHeader variant="stack" breadcrumb={breadcrumb} eyebrow={`LOT ${feature.lot}`} title={feature.label} subtitle={feature.description} actions={<PendingContractBadge />} />
      <InfoBox>Cette fonction sera disponible dès que le backend commun publiera les routes ci-dessous. Elle est signalée au chef de groupe.</InfoBox>
      <Panel>
        <PanelHeading title="Routes du contrat attendues" subtitle="Document « Contrat API commun »" />
        {feature.routes.map((k) => (
          <View key={k} style={styles.row}>
            <Text style={styles.method}>{ROUTES[k].method}</Text>
            <Text style={styles.path}>{ROUTES[k].path}</Text>
            {isServed(k) ? null : <PendingContractBadge />}
          </View>
        ))}
      </Panel>
    </Page>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 21, paddingVertical: 13, borderTopWidth: 1, borderColor: COLORS.border, flexWrap: "wrap" },
  method: { fontFamily: FONTS.semibold, fontSize: 11, color: COLORS.primary, width: 48 },
  path: { ...TYPOGRAPHY.small, color: COLORS.foreground, flex: 1, minWidth: 160 },
});
