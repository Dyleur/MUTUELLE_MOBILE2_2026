import React from "react";
import { StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native";
import { COLORS, RADIUS, SHADOW, SPACING, TYPOGRAPHY } from "../../theme/tokens";

/** .panel du design : carte blanche, bordure fine, ombre douce. */
export const Panel: React.FC<{ children: React.ReactNode; style?: StyleProp<ViewStyle>; padded?: boolean }> = ({ children, style, padded = false }) => (
  <View style={[styles.panel, padded && styles.padded, style]}>{children}</View>
);

/** .panel-heading : titre, sous-titre, élément à droite. */
export const PanelHeading: React.FC<{ title: string; subtitle?: string; right?: React.ReactNode }> = ({ title, subtitle, right }) => (
  <View style={styles.heading}>
    <View style={styles.flex}>
      <Text style={TYPOGRAPHY.h2}>{title}</Text>
      {subtitle ? <Text style={styles.sub}>{subtitle}</Text> : null}
    </View>
    {right}
  </View>
);

/** .info-box du design. */
export const InfoBox: React.FC<{ children: React.ReactNode; style?: StyleProp<ViewStyle> }> = ({ children, style }) => (
  <View style={[styles.info, style]}>{typeof children === "string" ? <Text style={styles.infoText}>{children}</Text> : children}</View>
);

const styles = StyleSheet.create({
  flex: { flex: 1 },
  panel: { backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.lg, ...SHADOW, minWidth: 0 },
  padded: { padding: 21 },
  heading: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 21, paddingTop: 21, paddingBottom: SPACING.md },
  sub: { ...TYPOGRAPHY.small, color: COLORS.mutedForeground, marginTop: 4 },
  info: { backgroundColor: COLORS.secondary, borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.md + 1, padding: 16, marginVertical: SPACING.md },
  infoText: { ...TYPOGRAPHY.body, color: COLORS.primary },
});
