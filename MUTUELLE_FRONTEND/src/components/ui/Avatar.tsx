import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { COLORS, FONTS, TONES, Tone, TYPOGRAPHY } from "../../theme/tokens";
import { initials } from "../../utils/format";

const ORDER: Tone[] = ["mint", "peach", "lavender", "blue"];
/** Ton stable pour un même identifiant (affichage seulement). */
export const toneFor = (key: string): Tone => ORDER[[...key].reduce((a, c) => a + c.charCodeAt(0), 0) % ORDER.length];

export const Avatar: React.FC<{ first?: string | null; last?: string | null; tone?: Tone; size?: number }> = ({ first, last, tone = "mint", size = 34 }) => (
  <View style={[styles.av, { width: size, height: size, borderRadius: size / 2, backgroundColor: TONES[tone].bg }]}>
    <Text style={[styles.txt, { color: TONES[tone].ink, fontSize: size * 0.32 }]}>{initials(first, last)}</Text>
  </View>
);

/** .member-cell : avatar + nom + ligne secondaire. */
export const MemberCell: React.FC<{ first?: string | null; last?: string | null; sub?: string; id?: string }> = ({ first, last, sub, id }) => (
  <View style={styles.cell}>
    <Avatar first={first} last={last} tone={toneFor(id ?? `${first}${last}`)} />
    <View style={styles.flex}>
      <Text style={styles.name} numberOfLines={1}>{[first, last].filter(Boolean).join(" ") || "—"}</Text>
      {sub ? <Text style={styles.sub} numberOfLines={1}>{sub}</Text> : null}
    </View>
  </View>
);

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  av: { alignItems: "center", justifyContent: "center" },
  txt: { fontFamily: FONTS.semibold },
  cell: { flexDirection: "row", alignItems: "center", gap: 9, flex: 1, minWidth: 0 },
  name: { fontFamily: FONTS.medium, fontSize: 13, color: COLORS.foreground },
  sub: { ...TYPOGRAPHY.tiny, color: COLORS.mutedForeground, marginTop: 2 },
});
