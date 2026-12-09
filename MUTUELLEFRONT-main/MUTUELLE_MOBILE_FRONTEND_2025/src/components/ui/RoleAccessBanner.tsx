import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { BORDER_RADIUS, COLORS, FONT_SIZES, SPACING } from "../../constants/config";
import type { User } from "../../types/user.types";
import { canAdminWrite, getAdminRole, getRoleLabel } from "../../utils/roles";

type RoleAccessBannerProps = {
  user?: User | null;
  adminProfile?: { role?: string; intitule?: string } | null;
  compact?: boolean;
};

/**
 * Bandeau visible sur tous les écrans « Responsable » pour rendre le rôle
 * et le mode d'accès immédiatement distinguables d'un compte à l'autre.
 */
export default function RoleAccessBanner({
  user,
  adminProfile,
  compact = false,
}: RoleAccessBannerProps) {
  const role = getAdminRole(user, adminProfile);
  const canWrite = canAdminWrite(role);

  return (
    <View
      style={[
        styles.banner,
        canWrite ? styles.write : styles.read,
        compact && styles.compact,
      ]}
    >
      <Ionicons
        name={canWrite ? "checkmark-circle" : "eye-outline"}
        size={compact ? 16 : 20}
        color={canWrite ? "#0E7C4A" : "#9A6700"}
      />
      <View style={styles.text}>
        <Text style={[styles.title, { color: canWrite ? "#0E7C4A" : "#9A6700" }]}>
          {getRoleLabel(role)} · {canWrite ? "Écriture autorisée" : "Lecture seule"}
        </Text>
        {!compact && (
          <Text style={styles.subtitle}>
            {canWrite
              ? "Vous pouvez créer, modifier et valider les opérations."
              : "Consultation uniquement : les actions de modification sont masquées."}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
  },
  compact: {
    marginHorizontal: SPACING.md,
    marginTop: SPACING.xs,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
  },
  write: { backgroundColor: "#E7F7EF", borderColor: "#0E7C4A" },
  read: { backgroundColor: "#FFF6E0", borderColor: "#9A6700" },
  text: { flex: 1, marginLeft: SPACING.sm },
  title: { fontSize: FONT_SIZES.sm, fontWeight: "800" },
  subtitle: { fontSize: FONT_SIZES.xs, color: COLORS.textSecondary, marginTop: 2 },
});
