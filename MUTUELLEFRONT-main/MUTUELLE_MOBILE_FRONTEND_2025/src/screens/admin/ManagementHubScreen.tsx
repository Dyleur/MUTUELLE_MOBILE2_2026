import React from "react";
import { View, Text, ScrollView, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { COLORS, SPACING, BORDER_RADIUS, TYPOGRAPHY } from "../../constants/config";
import { useAuthContext } from "../../context/AuthContext";
import { useAppContext } from "../../context/AppContext";
import { canAdminWrite, getAdminRole } from "../../utils/roles";
import { featuresFor, getContractStatus, FeatureEntry } from "../../navigation/featureRegistry";
import { ScreenHeader, Card, StatusBadge, RoleAccessBanner } from "../../components/ui";
import { useResponsive } from "../../hooks/useResponsive";

/**
 * Point d'entrée unique vers toutes les fonctions du périmètre.
 * - Secrétaire Générale : espace d'administration (écriture).
 * - Président / Trésorier / Commissaire : tableau de bord en lecture seule.
 * La liste est générée depuis navigation/featureRegistry.ts.
 */
export default function ManagementHubScreen() {
  const navigation = useNavigation<any>();
  const { user } = useAuthContext();
  const appContext: any = useAppContext();
  const role = getAdminRole(user, appContext?.adminProfile);
  const writer = canAdminWrite(role);
  const { gridColumns, contentMaxWidth } = useResponsive();

  const entries = featuresFor(writer ? "admin" : "dashboard");
  const groups: { title: string; items: FeatureEntry[] }[] = [
    { title: writer ? "Opérations" : "Modules (consultation)", items: entries.filter((f) => f.write && getContractStatus(f) === "publiee") },
    { title: "Suivi", items: entries.filter((f) => !f.write && getContractStatus(f) !== "en_attente_contrat") },
    { title: "En attente de contrat", items: entries.filter((f) => getContractStatus(f) === "en_attente_contrat") },
  ].filter((g) => g.items.length > 0);

  const cardWidth = `${100 / gridColumns - 2}%` as const;

  return (
    <View style={styles.container}>
      <ScreenHeader
        title={writer ? "Gestion" : "Modules"}
        subtitle={writer ? "Espace d'administration" : "Tableau de bord — lecture seule"}
        icon="grid"
        variant="tab"
      />
      <RoleAccessBanner user={user} adminProfile={appContext?.adminProfile} compact />
      <ScrollView contentContainerStyle={[styles.content, contentMaxWidth ? { maxWidth: contentMaxWidth, alignSelf: "center", width: "100%" } : null]}>
        {groups.map((g) => (
          <View key={g.title} style={styles.group}>
            <Text style={styles.groupTitle}>{g.title}</Text>
            <View style={styles.grid}>
              {g.items.map((f) => {
                const status = getContractStatus(f);
                return (
                  <Card
                    key={f.key}
                    style={[styles.tile, { width: cardWidth }]}
                    onPress={() => navigation.navigate(f.route)}
                    accessibilityLabel={`${f.label}. ${f.description}`}
                  >
                    <View style={[styles.iconWrap, { backgroundColor: `${f.color}1A` }]}>
                      <Ionicons name={f.icon} size={24} color={f.color} />
                    </View>
                    <Text style={styles.tileTitle} numberOfLines={2}>{f.label}</Text>
                    <Text style={styles.tileDesc} numberOfLines={2}>{f.description}</Text>
                    {status === "en_attente_contrat" ? (
                      <StatusBadge status="en_attente_contrat" />
                    ) : status === "hors_contrat" ? (
                      <StatusBadge status="info" label="Service externe" />
                    ) : f.write && !writer ? (
                      <StatusBadge status="lecture_seule" />
                    ) : null}
                  </Card>
                );
              })}
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.surface },
  content: { padding: SPACING.md, paddingBottom: 140 },
  group: { marginBottom: SPACING.lg },
  groupTitle: { ...TYPOGRAPHY.label, color: COLORS.textSecondary, textTransform: "uppercase", marginBottom: SPACING.sm },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" },
  tile: { minHeight: 140, gap: SPACING.xs },
  iconWrap: { width: 44, height: 44, borderRadius: BORDER_RADIUS.md, alignItems: "center", justifyContent: "center", marginBottom: SPACING.xs },
  tileTitle: { ...TYPOGRAPHY.bodyStrong, color: COLORS.text },
  tileDesc: { ...TYPOGRAPHY.caption, fontSize: 12, color: COLORS.textSecondary },
});
