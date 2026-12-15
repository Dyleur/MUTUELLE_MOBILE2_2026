import React from "react";
import { StyleSheet, View } from "react-native";
import { COLORS } from "../../theme/tokens";

/** .progress-track du design ; `ratio` (0–1) est fourni tel quel par l'appelant. */
export const ProgressBar: React.FC<{ ratio: number }> = ({ ratio }) => (
  <View style={styles.track}><View style={[styles.bar, { width: `${Math.max(0, Math.min(1, ratio)) * 100}%` }]} /></View>
);
const styles = StyleSheet.create({
  track: { height: 5, backgroundColor: COLORS.border, borderRadius: 5, overflow: "hidden", marginTop: 8 },
  bar: { height: "100%", backgroundColor: COLORS.primary, borderRadius: 5 },
});
