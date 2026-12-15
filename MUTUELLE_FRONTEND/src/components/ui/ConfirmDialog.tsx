import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { COLORS, TYPOGRAPHY } from "../../theme/tokens";
import { Button } from "./Button";
import { Modal } from "./Modal";

export interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message?: string;
  details?: { label: string; value: string }[];
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Confirmation explicite de toute action d'écriture (remplace Alert.alert, inopérant sur le web). */
export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  visible, title, message, details, confirmLabel = "Confirmer", cancelLabel = "Annuler", destructive = false, loading = false, onConfirm, onCancel,
}) => (
  <Modal visible={visible} title={title} onClose={onCancel} dismissable={!loading}>
    {message ? <Text style={styles.message}>{message}</Text> : null}
    {details?.length ? (
      <View style={styles.details}>
        {details.map((d) => (
          <View key={d.label} style={styles.row}>
            <Text style={styles.k}>{d.label}</Text>
            <Text style={styles.v}>{d.value}</Text>
          </View>
        ))}
      </View>
    ) : null}
    <View style={styles.actions}>
      <Button title={cancelLabel} variant="secondary" onPress={onCancel} disabled={loading} style={styles.flex} />
      <Button title={confirmLabel} variant={destructive ? "danger" : "primary"} onPress={onConfirm} loading={loading} style={styles.flex} />
    </View>
  </Modal>
);

const styles = StyleSheet.create({
  flex: { flex: 1 },
  message: { ...TYPOGRAPHY.body, color: COLORS.mutedForeground },
  details: { backgroundColor: COLORS.secondary, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border, padding: 14, marginTop: 14, gap: 8 },
  row: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  k: { ...TYPOGRAPHY.small, color: COLORS.mutedForeground },
  v: { ...TYPOGRAPHY.smallMedium, color: COLORS.foreground, flexShrink: 1, textAlign: "right" },
  actions: { flexDirection: "row", gap: 10, marginTop: 22 },
});
