import React from "react";
import { Modal, View, Text, StyleSheet, TouchableWithoutFeedback } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, SPACING, BORDER_RADIUS, TYPOGRAPHY, SHADOWS } from "../../constants/config";
import { Button } from "./Button";

export interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Action destructrice (suppression, déconnexion…) : bouton rouge. */
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Confirmation générique. Pour une transaction financière, utiliser TransactionConfirmationModal. */
export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  visible,
  title,
  message,
  confirmLabel = "Confirmer",
  cancelLabel = "Annuler",
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
}) => (
  <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
    <TouchableWithoutFeedback onPress={loading ? undefined : onCancel}>
      <View style={styles.overlay}>
        <TouchableWithoutFeedback>
          <View style={styles.dialog} accessibilityViewIsModal>
            <View style={[styles.iconWrap, { backgroundColor: destructive ? `${COLORS.error}1A` : `${COLORS.primary}1A` }]}>
              <Ionicons
                name={destructive ? "warning-outline" : "help-circle-outline"}
                size={28}
                color={destructive ? COLORS.error : COLORS.primary}
              />
            </View>
            <Text style={styles.title}>{title}</Text>
            {message ? <Text style={styles.message}>{message}</Text> : null}
            <View style={styles.actions}>
              <Button title={cancelLabel} variant="secondary" onPress={onCancel} disabled={loading} style={styles.action} />
              <Button
                title={confirmLabel}
                variant={destructive ? "danger" : "primary"}
                onPress={onConfirm}
                loading={loading}
                style={styles.action}
              />
            </View>
          </View>
        </TouchableWithoutFeedback>
      </View>
    </TouchableWithoutFeedback>
  </Modal>
);

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: COLORS.overlay, alignItems: "center", justifyContent: "center", padding: SPACING.lg },
  dialog: {
    width: "100%",
    maxWidth: 420,
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    alignItems: "center",
    ...SHADOWS.raised,
  },
  iconWrap: { width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center", marginBottom: SPACING.md },
  title: { ...TYPOGRAPHY.subtitle, color: COLORS.text, textAlign: "center" },
  message: { ...TYPOGRAPHY.caption, color: COLORS.textSecondary, textAlign: "center", marginTop: SPACING.sm },
  actions: { flexDirection: "row", gap: SPACING.sm, marginTop: SPACING.lg, alignSelf: "stretch" },
  action: { flex: 1 },
});
