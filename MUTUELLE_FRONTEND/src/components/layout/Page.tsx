import React from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useIsFetching, useQueryClient } from "@tanstack/react-query";
import { COLORS, FONTS } from "../../theme/tokens";
import { useResponsive } from "../../theme/useResponsive";

/** <main> + .page-footer du design ; tirer vers le bas relit toutes les données de l'écran. */
export const Page: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { pagePadding, isPhone } = useResponsive();
  const qc = useQueryClient();
  const fetching = useIsFetching() > 0;
  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[styles.content, { padding: pagePadding }]}
      refreshControl={<RefreshControl refreshing={false} onRefresh={() => qc.invalidateQueries()} tintColor={COLORS.primary} />}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.inner}>{children}</View>
      <View style={[styles.footer, isPhone && styles.footerPhone]}>
        <Text style={styles.footText}>© 2026 Mutuelle ENSPY</Text>
        <Text style={styles.footText}>La solidarité nous rassemble.</Text>
        <View style={styles.live}>
          <View style={[styles.dot, fetching && { backgroundColor: COLORS.warning }]} />
          <Text style={styles.footText}>{fetching ? "Synchronisation…" : "Données du serveur"}</Text>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  content: { paddingBottom: 28 },
  inner: { width: "100%", maxWidth: 1600, alignSelf: "center" },
  footer: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 26, gap: 10, maxWidth: 1600, width: "100%", alignSelf: "center" },
  footerPhone: { flexDirection: "column", alignItems: "flex-start", gap: 4 },
  footText: { fontFamily: FONTS.regular, fontSize: 10, color: COLORS.mutedForeground },
  live: { flexDirection: "row", gap: 6, alignItems: "center" },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.primary },
});
