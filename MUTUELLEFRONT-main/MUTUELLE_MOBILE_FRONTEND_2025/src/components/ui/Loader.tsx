import React from "react";
import { View, ActivityIndicator, Text, StyleSheet } from "react-native";
import { COLORS, SPACING, TYPOGRAPHY } from "../../constants/config";

export interface LoaderProps {
  label?: string;
  /** Occupe tout l'espace disponible (écran) ou s'insère dans le flux. */
  fullScreen?: boolean;
  color?: string;
}

/** Indicateur de chargement commun. */
export const Loader: React.FC<LoaderProps> = ({ label = "Chargement…", fullScreen = false, color }) => (
  <View
    style={[styles.container, fullScreen && styles.full]}
    accessibilityRole="progressbar"
    accessibilityLabel={label}
  >
    <ActivityIndicator size={fullScreen ? "large" : "small"} color={color || COLORS.primary} />
    {label ? <Text style={styles.label}>{label}</Text> : null}
  </View>
);

const styles = StyleSheet.create({
  container: { alignItems: "center", justifyContent: "center", paddingVertical: SPACING.xl, gap: SPACING.sm },
  full: { flex: 1, paddingVertical: SPACING.xxl },
  label: { ...TYPOGRAPHY.caption, color: COLORS.textSecondary },
});
