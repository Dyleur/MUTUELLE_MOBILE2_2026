import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { COLORS, FONTS, TYPOGRAPHY } from "../../theme/tokens";
import { useResponsive } from "../../theme/useResponsive";
import { Icon } from "./Icon";

export interface Column<T> {
  key: string;
  title: string;
  /** Largeur relative de la colonne (flex). */
  flex?: number;
  align?: "left" | "right";
  render: (row: T) => React.ReactNode;
}

/**
 * Tableau du design (thead en capitales, lignes séparées) sur grand écran ;
 * sur téléphone, chaque ligne devient une carte (première colonne en tête, les autres en libellé : valeur).
 */
export function DataTable<T>({ rows, columns, keyOf, onRowPress, footer }: {
  rows: T[]; columns: Column<T>[]; keyOf: (r: T) => string; onRowPress?: (r: T) => void; footer?: React.ReactNode;
}) {
  const { isPhone } = useResponsive();
  const cell = (c: Column<T>, r: T) => {
    const v = c.render(r);
    return typeof v === "string" || typeof v === "number" ? <Text style={[styles.td, c.align === "right" && styles.right]}>{v}</Text> : v;
  };
  if (isPhone) {
    return (
      <View>
        {rows.map((r) => {
          const [first, ...rest] = columns;
          const content = (
            <View style={styles.card}>
              <View style={styles.cardHead}>
                <View style={{ flex: 1 }}>{cell(first, r)}</View>
                {onRowPress ? <Icon name="chevron-right" size={17} color={COLORS.mutedForeground} /> : null}
              </View>
              {rest.map((c) => (
                <View key={c.key} style={styles.cardRow}>
                  <Text style={styles.cardLabel}>{c.title}</Text>
                  <View style={styles.cardValue}>{cell({ ...c, align: "right" }, r)}</View>
                </View>
              ))}
            </View>
          );
          return onRowPress ? <Pressable key={keyOf(r)} onPress={() => onRowPress(r)} accessibilityRole="button">{content}</Pressable> : <View key={keyOf(r)}>{content}</View>;
        })}
        {footer}
      </View>
    );
  }
  return (
    <View>
      <View style={styles.thead}>
        {columns.map((c) => <Text key={c.key} style={[styles.th, { flex: c.flex ?? 1 }, c.align === "right" && styles.right]}>{c.title.toUpperCase()}</Text>)}
        {onRowPress ? <View style={{ width: 28 }} /> : null}
      </View>
      {rows.map((r) => {
        const line = (pressed: boolean) => (
          <View style={[styles.tr, pressed && { backgroundColor: COLORS.background }]}>
            {columns.map((c) => <View key={c.key} style={[styles.tdWrap, { flex: c.flex ?? 1 }, c.align === "right" && { alignItems: "flex-end" }]}>{cell(c, r)}</View>)}
            {onRowPress ? <View style={{ width: 28, alignItems: "flex-end" }}><Icon name="arrow-up-right" size={17} color={COLORS.mutedForeground} /></View> : null}
          </View>
        );
        return onRowPress
          ? <Pressable key={keyOf(r)} onPress={() => onRowPress(r)} accessibilityRole="button">{({ pressed }) => line(pressed)}</Pressable>
          : <View key={keyOf(r)}>{line(false)}</View>;
      })}
      {footer}
    </View>
  );
}

/** Montant coloré (.amount-positive / .amount-out) : le signe vient du sens fourni par le serveur. */
export const AmountText: React.FC<{ text: string; direction?: "in" | "out" | "none" }> = ({ text, direction = "none" }) => (
  <Text style={[styles.amount, direction === "in" && { color: COLORS.primary }, direction === "out" && { color: COLORS.peachInk }]}>
    {direction === "in" ? "+ " : direction === "out" ? "− " : ""}{text}<Text style={styles.cur}> FCFA</Text>
  </Text>
);

const styles = StyleSheet.create({
  thead: { flexDirection: "row", paddingHorizontal: 21, paddingVertical: 11, backgroundColor: COLORS.background, borderTopWidth: 1, borderBottomWidth: 1, borderColor: COLORS.border, gap: 12 },
  th: { fontFamily: FONTS.semibold, fontSize: 10, letterSpacing: 0.8, color: COLORS.mutedForeground },
  tr: { flexDirection: "row", alignItems: "center", paddingHorizontal: 21, paddingVertical: 13, borderBottomWidth: 1, borderColor: COLORS.border, gap: 12, minHeight: 58 },
  tdWrap: { minWidth: 0, justifyContent: "center" },
  td: { ...TYPOGRAPHY.small, color: COLORS.foreground },
  right: { textAlign: "right" },
  card: { marginHorizontal: 14, marginBottom: 10, padding: 14, borderWidth: 1, borderColor: COLORS.border, borderRadius: 9, backgroundColor: COLORS.card, gap: 8 },
  cardHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  cardRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12 },
  cardLabel: { ...TYPOGRAPHY.tiny, color: COLORS.mutedForeground },
  cardValue: { flexShrink: 1, alignItems: "flex-end" },
  amount: { fontFamily: FONTS.medium, fontSize: 13, color: COLORS.foreground },
  cur: { fontFamily: FONTS.regular, fontSize: 10, color: COLORS.mutedForeground },
});
