import React from "react";
import { Modal as RNModal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { COLORS, RADIUS, SHADOW, TYPOGRAPHY } from "../../theme/tokens";
import { Icon } from "./Icon";

/** .modal du design : fond flouté, carte arrondie 14, titre + bouton fermer. Fonctionne sur web et mobile. */
export const Modal: React.FC<{ visible: boolean; title: string; onClose: () => void; children: React.ReactNode; dismissable?: boolean }> = ({
  visible, title, onClose, children, dismissable = true,
}) => (
  <RNModal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
    <Pressable style={styles.backdrop} onPress={dismissable ? onClose : undefined} accessibilityLabel="Fermer">
      <Pressable style={styles.modal} onPress={() => {}} accessibilityViewIsModal>
        <View style={styles.heading}>
          <Text style={styles.title} accessibilityRole="header">{title}</Text>
          <Pressable onPress={onClose} style={styles.close} accessibilityRole="button" accessibilityLabel="Fermer">
            <Icon name="x" size={20} color={COLORS.mutedForeground} />
          </Pressable>
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" style={styles.body}>{children}</ScrollView>
      </Pressable>
    </Pressable>
  </RNModal>
);

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: COLORS.overlay, alignItems: "center", justifyContent: "center", padding: 20 },
  modal: { backgroundColor: COLORS.card, borderRadius: RADIUS.xxl, padding: 24, width: 460, maxWidth: "100%", maxHeight: "90%", ...SHADOW },
  heading: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 8 },
  title: { ...TYPOGRAPHY.h2, fontSize: 19, flex: 1 },
  close: { width: 40, height: 40, alignItems: "center", justifyContent: "center", borderRadius: RADIUS.sm },
  body: { flexGrow: 0 },
});
