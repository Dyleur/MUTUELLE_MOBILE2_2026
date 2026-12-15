import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { COLORS, FONTS, TYPOGRAPHY } from "../../theme/tokens";

export interface DonutSlice { label: string; value: number; color: string }

/**
 * Anneau de répartition (.donut du design). Les valeurs sont des EFFECTIFS déjà comptés
 * (nombre de membres par état renvoyé par le serveur) : aucun montant n'est calculé ici.
 */
export const Donut: React.FC<{ slices: DonutSlice[]; total: number; caption: string; size?: number }> = ({ slices, total, caption, size = 150 }) => {
  const stroke = 13;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <View style={{ alignItems: "center" }}>
      <View style={{ width: size, height: size }}>
        <Svg width={size} height={size} style={{ transform: [{ rotate: "-90deg" }] }}>
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={COLORS.muted} strokeWidth={stroke} fill="none" />
          {total > 0 && slices.map((s) => {
            const len = (s.value / total) * c;
            const gap = slices.length > 1 ? 2 : 0;
            const el = <Circle key={s.label} cx={size / 2} cy={size / 2} r={r} stroke={s.color} strokeWidth={stroke} fill="none"
              strokeDasharray={`${Math.max(0, len - gap)} ${c}`} strokeDashoffset={-offset} />;
            offset += len;
            return el;
          })}
        </Svg>
        <View style={[StyleSheet.absoluteFill, styles.center]}>
          <Text style={styles.total}>{total}</Text>
          <Text style={styles.caption}>{caption}</Text>
        </View>
      </View>
    </View>
  );
};

/** Légende de l'anneau (.distribution-legend). */
export const DonutLegend: React.FC<{ slices: DonutSlice[]; total: number }> = ({ slices, total }) => (
  <View style={styles.legend}>
    {slices.map((s) => (
      <View key={s.label} style={styles.row}>
        <View style={[styles.dot, { backgroundColor: s.color }]} />
        <Text style={styles.lbl}>{s.label}</Text>
        <Text style={styles.val}>{s.value}</Text>
        <Text style={styles.pct}>{total > 0 ? `${Math.round((s.value / total) * 100)} %` : "—"}</Text>
      </View>
    ))}
  </View>
);

const styles = StyleSheet.create({
  center: { alignItems: "center", justifyContent: "center" },
  total: { fontFamily: FONTS.semibold, fontSize: 30, letterSpacing: -1, color: COLORS.foreground },
  caption: { ...TYPOGRAPHY.tiny, color: COLORS.mutedForeground },
  legend: { gap: 10, marginTop: 16, alignSelf: "stretch", paddingHorizontal: 21 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  lbl: { ...TYPOGRAPHY.small, color: COLORS.foreground, flex: 1 },
  val: { fontFamily: FONTS.semibold, fontSize: 12, color: COLORS.foreground, minWidth: 30, textAlign: "right" },
  pct: { ...TYPOGRAPHY.tiny, color: COLORS.mutedForeground, minWidth: 40, textAlign: "right" },
});
