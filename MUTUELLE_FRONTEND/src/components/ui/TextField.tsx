import React from "react";
import { StyleSheet, Text, TextInput, TextInputProps, View } from "react-native";
import { COLORS, FONTS, RADIUS, SPACING, TOUCH_MIN, TYPOGRAPHY } from "../../theme/tokens";

export interface TextFieldProps extends TextInputProps {
  label: string;
  error?: string | null;
  helper?: string;
  required?: boolean;
}

/** Champ des formulaires du design (.modal form label / input). */
export const TextField: React.FC<TextFieldProps> = ({ label, error, helper, required, style, ...props }) => {
  const [focus, setFocus] = React.useState(false);
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}{required ? <Text style={{ color: COLORS.destructive }}> *</Text> : null}</Text>
      <TextInput
        placeholderTextColor={COLORS.mutedForeground}
        accessibilityLabel={label}
        {...props}
        onFocus={(e) => { setFocus(true); props.onFocus?.(e); }}
        onBlur={(e) => { setFocus(false); props.onBlur?.(e); }}
        style={[styles.input, focus && styles.focus, !!error && styles.err, style]}
      />
      {error ? <Text style={styles.errText}>{error}</Text> : helper ? <Text style={styles.helper}>{helper}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { marginTop: SPACING.lg },
  label: { fontFamily: FONTS.medium, fontSize: 13, color: COLORS.foreground, marginBottom: 7 },
  input: {
    minHeight: TOUCH_MIN, borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.sm + 1, paddingHorizontal: 11,
    backgroundColor: COLORS.card, color: COLORS.foreground, fontFamily: FONTS.regular, fontSize: 14,
  },
  focus: { borderColor: COLORS.primary },
  err: { borderColor: COLORS.destructive },
  errText: { ...TYPOGRAPHY.small, color: COLORS.destructive, marginTop: 4 },
  helper: { ...TYPOGRAPHY.small, color: COLORS.mutedForeground, marginTop: 4 },
});
