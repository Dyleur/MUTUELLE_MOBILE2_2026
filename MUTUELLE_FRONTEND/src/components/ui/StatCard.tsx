import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { COLORS, FONTS, RADIUS, SHADOW, TONES, Tone, TYPOGRAPHY } from "../../theme/tokens";
import { Icon, IconName } from "./Icon";

export interface StatCardProps {
  label: string;
  value: string;
  icon: IconName;
  tone: Tone;
  /** Ligne d'information (verte avec flèche, ou neutre). */
  trend?: string;
  sub?: string;
  currency?: boolean;
  neutral?: boolean;
}

/** .stat-card du design. Les valeurs affichées viennent toutes du serveur. */
export const StatCard: React.FC<StatCardProps> = ({ label, value, icon, tone, trend, sub, currency = true, neutral = false }) => (
  <View style={styles.card}>
    <View style={styles.top}>
      <Text style={styles.label} numberOfLines={2}>{label}</Text>
      <View style={[styles.icon, { backgroundColor: TONES[tone].bg }]}><Icon name={icon} size={18} color={TONES[tone].ink} /></View>
    </View>
    <View style={styles.valueRow}>
      <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      {currency ? <Text style={styles.currency}>FCFA</Text> : null}
    </View>
    {trend ? (
      <View style={styles.trendRow}>
        {!neutral ? <Icon name="arrow-up-right" size={13} color={COLORS.primary} /> : null}
        <Text style={[styles.trend, neutral && { color: COLORS.mutedForeground }]}>{trend}</Text>
      </View>
    ) : null}
    {sub ? <Text style={styles.sub}>{sub}</Text> : null}
  </View>
);

const styles = StyleSheet.create({
  card: { flex: 1, backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.lg, padding: 18, ...SHADOW, minWidth: 0 },
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 6 },
  label: { ...TYPOGRAPHY.small, color: COLORS.mutedForeground, flex: 1 },
  icon: { width: 33, height: 33, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  valueRow: { flexDirection: "row", alignItems: "baseline", marginTop: 13, gap: 5 },
  value: { ...TYPOGRAPHY.stat, color: COLORS.foreground, flexShrink: 1 },
  currency: { fontFamily: FONTS.medium, fontSize: 10, color: COLORS.mutedForeground },
  trendRow: { flexDirection: "row", alignItems: "center", gap: 3, marginTop: 12 },
  trend: { fontFamily: FONTS.semibold, fontSize: 11, color: COLORS.primary },
  sub: { ...TYPOGRAPHY.tiny, color: COLORS.mutedForeground, marginTop: 4 },
});
