import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { COLORS, TYPOGRAPHY } from "../../theme/tokens";
import { Button } from "./Button";
import { Icon, IconName } from "./Icon";
import { Modal } from "./Modal";

/** Ligne libellé / valeur (fiches de détail). */
export const KeyValue: React.FC<{ label: string; value: React.ReactNode; strong?: boolean }> = ({ label, value, strong }) => (
  <View style={styles.kv}>
    <Text style={styles.k}>{label}</Text>
    {typeof value === "string" || typeof value === "number"
      ? <Text style={[styles.v, strong && { fontFamily: "Inter-SemiBold" }]}>{value}</Text>
      : value}
  </View>
);

/** Résultat d'une opération réussie, affiché APRÈS la réponse du serveur. */
export const SuccessModal: React.FC<{ visible: boolean; title: string; message?: string; onClose: () => void }> = ({ visible, title, message, onClose }) => (
  <Modal visible={visible} title={title} onClose={onClose}>
    <View style={styles.ok}>
      <View style={styles.okCircle}><Icon name="check" size={26} color={COLORS.primary} /></View>
      {message ? <Text style={styles.okMsg}>{message}</Text> : null}
      <Button title="Fermer" onPress={onClose} fullWidth style={{ marginTop: 18 }} />
    </View>
  </Modal>
);

/** .bottom-note du design. */
export const BottomNote: React.FC<{ text: string; end?: string; icon?: IconName }> = ({ text, end, icon = "shield" }) => (
  <View style={styles.note}>
    <Icon name={icon} size={15} color={COLORS.primary} />
    <Text style={[styles.noteText, { flex: 1 }]}>{text}</Text>
    {end ? <Text style={styles.noteText}>{end}</Text> : null}
  </View>
);

const styles = StyleSheet.create({
  kv: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 14, paddingVertical: 10, borderBottomWidth: 1, borderColor: COLORS.border },
  k: { ...TYPOGRAPHY.small, color: COLORS.mutedForeground },
  v: { ...TYPOGRAPHY.bodyMedium, color: COLORS.foreground, flexShrink: 1, textAlign: "right" },
  ok: { alignItems: "center", paddingTop: 8 },
  okCircle: { width: 56, height: 56, borderRadius: 28, backgroundColor: COLORS.mint, alignItems: "center", justifyContent: "center" },
  okMsg: { ...TYPOGRAPHY.body, color: COLORS.mutedForeground, textAlign: "center", marginTop: 12 },
  note: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 7, padding: 14, flexDirection: "row", gap: 8, alignItems: "center", marginTop: 22, flexWrap: "wrap" },
  noteText: { ...TYPOGRAPHY.tiny, color: COLORS.mutedForeground },
});
