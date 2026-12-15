import React from "react";
import { ActivityIndicator, Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native";
import { COLORS, FONTS, RADIUS, SPACING, TOUCH_MIN } from "../../theme/tokens";
import { Icon, IconName } from "./Icon";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

export interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: "md" | "sm";
  icon?: IconName;
  iconRight?: IconName;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

const P: Record<ButtonVariant, { bg: string; fg: string; border: string; pressed: string }> = {
  primary: { bg: COLORS.primary, fg: COLORS.primaryForeground, border: COLORS.primary, pressed: COLORS.bannerInk },
  secondary: { bg: COLORS.card, fg: COLORS.primary, border: COLORS.border, pressed: COLORS.mint },
  ghost: { bg: "transparent", fg: COLORS.primary, border: "transparent", pressed: COLORS.muted },
  danger: { bg: COLORS.destructive, fg: COLORS.primaryForeground, border: COLORS.destructive, pressed: COLORS.inactive },
};

/** .button / .button.primary / .button.secondary du design ; `loading` empêche le double clic. */
export const Button: React.FC<ButtonProps> = ({
  title, onPress, variant = "primary", size = "md", icon, iconRight, loading = false, disabled = false,
  fullWidth = false, style, accessibilityLabel,
}) => {
  const p = P[variant];
  const off = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: off, busy: loading }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base, size === "sm" && styles.sm,
        { backgroundColor: pressed ? p.pressed : p.bg, borderColor: p.border },
        fullWidth && styles.full, off && styles.off, style,
      ]}
    >
      {loading ? <ActivityIndicator size="small" color={p.fg} /> : (
        <View style={styles.row}>
          {icon ? <Icon name={icon} size={size === "sm" ? 15 : 17} color={p.fg} /> : null}
          <Text style={[styles.label, size === "sm" && styles.labelSm, { color: p.fg }]}>{title}</Text>
          {iconRight ? <Icon name={iconRight} size={size === "sm" ? 15 : 16} color={p.fg} /> : null}
        </View>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: { minHeight: TOUCH_MIN, paddingHorizontal: 15, borderRadius: RADIUS.sm + 1, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  sm: { minHeight: 36, paddingHorizontal: SPACING.md },
  full: { alignSelf: "stretch" },
  off: { opacity: 0.55 },
  row: { flexDirection: "row", alignItems: "center", gap: 7 },
  label: { fontFamily: FONTS.medium, fontSize: 13 },
  labelSm: { fontSize: 12 },
});
