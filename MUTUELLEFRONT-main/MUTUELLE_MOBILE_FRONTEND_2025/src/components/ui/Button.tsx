import React from "react";
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  StyleSheet,
  View,
  StyleProp,
  ViewStyle,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  COLORS,
  SPACING,
  BORDER_RADIUS,
  TYPOGRAPHY,
  TOUCH_MIN,
} from "../../constants/config";

export type ButtonVariant = "primary" | "secondary" | "danger" | "success" | "ghost";
export type ButtonSize = "md" | "sm";

export interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: keyof typeof Ionicons.glyphMap;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

const PALETTE: Record<ButtonVariant, { bg: string; fg: string; border: string }> = {
  primary: { bg: COLORS.primary, fg: COLORS.textInverse, border: COLORS.primary },
  secondary: { bg: COLORS.background, fg: COLORS.primary, border: COLORS.primary },
  danger: { bg: COLORS.error, fg: COLORS.textInverse, border: COLORS.error },
  success: { bg: COLORS.success, fg: COLORS.textInverse, border: COLORS.success },
  ghost: { bg: "transparent", fg: COLORS.primary, border: "transparent" },
};

/** Bouton commun : variantes, taille tactile min. 44, état chargement. */
export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = "primary",
  size = "md",
  icon,
  loading = false,
  disabled = false,
  fullWidth = false,
  style,
  accessibilityLabel,
}) => {
  const p = PALETTE[variant];
  const isDisabled = disabled || loading;

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.8}
      style={[
        styles.base,
        size === "sm" && styles.sm,
        { backgroundColor: p.bg, borderColor: p.border },
        fullWidth && styles.fullWidth,
        isDisabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={p.fg} />
      ) : (
        <View style={styles.content}>
          {icon && <Ionicons name={icon} size={size === "sm" ? 16 : 20} color={p.fg} style={styles.icon} />}
          <Text style={[styles.label, size === "sm" && styles.labelSm, { color: p.fg }]}>{title}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  base: {
    minHeight: TOUCH_MIN + 4,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm + 4,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
  },
  sm: {
    minHeight: TOUCH_MIN,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  fullWidth: { alignSelf: "stretch" },
  disabled: { opacity: 0.55 },
  content: { flexDirection: "row", alignItems: "center", justifyContent: "center" },
  icon: { marginRight: SPACING.sm },
  label: { ...TYPOGRAPHY.bodyStrong },
  labelSm: { fontSize: TYPOGRAPHY.caption.fontSize },
});
