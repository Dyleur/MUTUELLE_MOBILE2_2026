import React from "react";
import { View, TouchableOpacity, StyleSheet, StyleProp, ViewStyle } from "react-native";
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from "../../constants/config";

export interface CardProps {
  children: React.ReactNode;
  onPress?: () => void;
  /** Liseré de couleur à gauche (statut, type d'opération). */
  accentColor?: string;
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

/** Carte commune : surface, rayon, ombre et marges issus des tokens. */
export const Card: React.FC<CardProps> = ({
  children,
  onPress,
  accentColor,
  padded = true,
  style,
  accessibilityLabel,
}) => {
  const content = [
    styles.card,
    padded && styles.padded,
    accentColor ? { borderLeftWidth: 4, borderLeftColor: accentColor } : null,
    style,
  ];
  if (onPress) {
    return (
      <TouchableOpacity
        style={content}
        onPress={onPress}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
      >
        {children}
      </TouchableOpacity>
    );
  }
  return <View style={content}>{children}</View>;
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.sm,
    ...SHADOWS.card,
  },
  padded: { padding: SPACING.md },
});
