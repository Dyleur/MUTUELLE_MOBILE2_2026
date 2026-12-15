import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from "../../constants/config";
import { STRINGS } from "../../constants/strings";

/**
 * Le backend web réel (mutuelle_web) ne possède ni table ni endpoint de
 * renflouement. L'écran est conservé dans la navigation mais affiche
 * explicitement l'indisponibilité, sans appeler d'endpoint inexistant.
 */
export default function RenflouementScreen() {
  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>Renflouement</Text>
      </View>
      <View style={styles.card}>
        <Ionicons name="information-circle-outline" size={48} color={COLORS.primary} />
        <Text style={styles.message}>{STRINGS.notAvailableWithRealBackend}</Text>
        <Text style={styles.detail}>
          Aucune table de renflouement n'existe dans la base réelle. Les opérations
          enregistrées sont les versements et les sorties.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md },
  title: { fontSize: FONT_SIZES.xl, fontWeight: "700", color: COLORS.textDark },
  card: {
    margin: SPACING.lg,
    padding: SPACING.xl,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.surface,
    alignItems: "center",
  },
  message: {
    marginTop: SPACING.md,
    fontSize: FONT_SIZES.lg,
    fontWeight: "600",
    color: COLORS.textDark,
    textAlign: "center",
  },
  detail: {
    marginTop: SPACING.sm,
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    textAlign: "center",
    lineHeight: 20,
  },
});
