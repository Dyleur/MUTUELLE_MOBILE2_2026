import React from "react";
import { View, Text, TextInput, TextInputProps, StyleSheet } from "react-native";
import {
  COLORS,
  SPACING,
  BORDER_RADIUS,
  TYPOGRAPHY,
  TOUCH_MIN,
} from "../../constants/config";

export interface TextFieldProps extends TextInputProps {
  label: string;
  error?: string | null;
  helper?: string;
  required?: boolean;
}

/** Champ de saisie commun : libellé, aide, message d'erreur. */
export const TextField: React.FC<TextFieldProps> = ({
  label,
  error,
  helper,
  required,
  style,
  ...inputProps
}) => {
  const [focused, setFocused] = React.useState(false);
  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>
        {label}
        {required ? <Text style={styles.required}> *</Text> : null}
      </Text>
      <TextInput
        placeholderTextColor={COLORS.textLight}
        accessibilityLabel={label}
        {...inputProps}
        onFocus={(e) => {
          setFocused(true);
          inputProps.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          inputProps.onBlur?.(e);
        }}
        style={[
          styles.input,
          focused && styles.inputFocused,
          !!error && styles.inputError,
          style,
        ]}
      />
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : helper ? (
        <Text style={styles.helper}>{helper}</Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: { marginBottom: SPACING.md },
  label: { ...TYPOGRAPHY.label, color: COLORS.textSecondary, marginBottom: SPACING.xs, textTransform: "uppercase" },
  required: { color: COLORS.error },
  input: {
    minHeight: TOUCH_MIN + 4,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    ...TYPOGRAPHY.body,
    color: COLORS.text,
  },
  inputFocused: { borderColor: COLORS.primary, backgroundColor: COLORS.background },
  inputError: { borderColor: COLORS.error },
  error: { ...TYPOGRAPHY.caption, color: COLORS.error, marginTop: SPACING.xs },
  helper: { ...TYPOGRAPHY.caption, color: COLORS.textLight, marginTop: SPACING.xs },
});
