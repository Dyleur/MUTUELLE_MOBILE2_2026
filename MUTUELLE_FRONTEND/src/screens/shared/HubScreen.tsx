import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Badge, Icon, PendingContractBadge, ScreenHeader } from "../../components/ui";
import { Page } from "../../components/layout/Page";
import { COLORS, FONTS, RADIUS, SHADOW, TONES, TYPOGRAPHY } from "../../theme/tokens";
import { useResponsive } from "../../theme/useResponsive";
import { FEATURES, isFeatureServed } from "../../navigation/featureRegistry";
import { useSession } from "../../session/SessionContext";
import type { AppStackParamList } from "../../navigation/types";

/** Hub : toutes les fonctions de l'espace (Gestion pour la SG, Consultation pour le Président). */
export default function HubScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const { isReadOnly } = useSession();
  const { contentWidth } = useResponsive();
  const cols = contentWidth >= 1100 ? 4 : contentWidth >= 760 ? 3 : contentWidth >= 420 ? 2 : 1;
  return (
    <Page>
      <ScreenHeader
        breadcrumb={[isReadOnly ? "Tableau de bord" : "Espace administration", isReadOnly ? "Consultation" : "Gestion"]}
        eyebrow="GESTION DE LA MUTUELLE"
        title={isReadOnly ? "Consultation" : "Gestion"}
        subtitle={isReadOnly ? "Toutes les fonctions, en lecture seule." : "Toutes les fonctions de la mutuelle, à portée de main."}
        actions={<Badge label={isReadOnly ? "Lecture seule" : "Écriture autorisée"} tone={isReadOnly ? "info" : "good"} />}
      />
      <View style={styles.grid}>
        {FEATURES.map((f) => {
          const served = isFeatureServed(f);
          return (
            <View key={f.key} style={{ width: `${100 / cols}%`, padding: 7 }}>
              <Pressable onPress={() => navigation.navigate("Feature", { key: f.key })} accessibilityRole="button" accessibilityLabel={f.label}
                style={({ pressed }) => [styles.card, pressed && { borderColor: COLORS.primary }]}>
                <View style={styles.top}>
                  <View style={[styles.icon, { backgroundColor: TONES[f.tone].bg }]}><Icon name={f.icon} size={21} color={TONES[f.tone].ink} /></View>
                  <Icon name="arrow-up-right" size={17} color={COLORS.mutedForeground} />
                </View>
                <Text style={styles.title}>{f.label}</Text>
                <Text style={styles.desc}>{f.description}</Text>
                <View style={{ marginTop: 12 }}>{served ? <Badge label={`Lot ${f.lot}`} tone="neutral" /> : <PendingContractBadge />}</View>
              </Pressable>
            </View>
          );
        })}
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -7 },
  card: { backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.lg, padding: 20, minHeight: 168, ...SHADOW },
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  icon: { width: 42, height: 42, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  title: { ...TYPOGRAPHY.h2, marginTop: 16 },
  desc: { ...TYPOGRAPHY.small, color: COLORS.mutedForeground, marginTop: 4 },
});
