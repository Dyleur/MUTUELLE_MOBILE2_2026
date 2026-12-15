import React, { useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { COLORS, FONTS, RADIUS, TOUCH_MIN, TYPOGRAPHY } from "../../theme/tokens";
import { Icon } from "./Icon";
import { Modal } from "./Modal";

/** .search-field du design. */
export const SearchField: React.FC<{ value: string; onChange: (v: string) => void; placeholder?: string }> = ({ value, onChange, placeholder = "Rechercher…" }) => (
  <View style={styles.search}>
    <Icon name="search" size={17} color={COLORS.mutedForeground} />
    <TextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={COLORS.mutedForeground}
      style={styles.searchInput} accessibilityLabel={placeholder} />
    {value ? <Pressable onPress={() => onChange("")} accessibilityLabel="Effacer"><Icon name="x" size={16} color={COLORS.mutedForeground} /></Pressable> : null}
  </View>
);

export interface Option { value: string; label: string; sub?: string }

/** Liste déroulante (équivalent du <select> du design), ouverte dans une fenêtre, avec recherche si longue. */
export const Select: React.FC<{ label?: string; value: string; options: Option[]; onChange: (v: string) => void; placeholder?: string; compact?: boolean }> = ({
  label, value, options, onChange, placeholder = "Choisir…", compact,
}) => {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const current = options.find((o) => o.value === value);
  const shown = q ? options.filter((o) => `${o.label} ${o.sub ?? ""}`.toLocaleLowerCase("fr").includes(q.toLocaleLowerCase("fr"))) : options;
  return (
    <View style={compact ? undefined : styles.wrap}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <Pressable style={[styles.select, compact && styles.compact]} onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={label ?? placeholder}>
        <Text style={[styles.selectText, !current && { color: COLORS.mutedForeground }]} numberOfLines={1}>{current?.label ?? placeholder}</Text>
        <Icon name="chevron-down" size={15} color={COLORS.mutedForeground} />
      </Pressable>
      <Modal visible={open} title={label ?? placeholder} onClose={() => { setOpen(false); setQ(""); }}>
        {options.length > 8 ? <SearchField value={q} onChange={setQ} /> : null}
        <FlatList
          data={shown}
          keyExtractor={(o) => o.value}
          style={{ maxHeight: 380, marginTop: 8 }}
          renderItem={({ item }) => (
            <Pressable style={[styles.opt, item.value === value && styles.optOn]} onPress={() => { onChange(item.value); setOpen(false); setQ(""); }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.optText}>{item.label}</Text>
                {item.sub ? <Text style={styles.optSub}>{item.sub}</Text> : null}
              </View>
              {item.value === value ? <Icon name="check" size={16} color={COLORS.primary} /> : null}
            </Pressable>
          )}
        />
      </Modal>
    </View>
  );
};

/** Sélecteur segmenté (filtres de statut). */
export const Segmented: React.FC<{ value: string; options: Option[]; onChange: (v: string) => void }> = ({ value, options, onChange }) => (
  <View style={styles.seg}>
    {options.map((o) => (
      <Pressable key={o.value} onPress={() => onChange(o.value)} style={[styles.segItem, o.value === value && styles.segOn]} accessibilityRole="tab" accessibilityState={{ selected: o.value === value }}>
        <Text style={[styles.segText, o.value === value && styles.segTextOn]}>{o.label}</Text>
      </Pressable>
    ))}
  </View>
);

const styles = StyleSheet.create({
  wrap: { marginTop: 16 },
  label: { fontFamily: FONTS.medium, fontSize: 13, color: COLORS.foreground, marginBottom: 7 },
  search: { flexDirection: "row", alignItems: "center", gap: 9, borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.sm + 1, paddingHorizontal: 12, minHeight: 42, backgroundColor: COLORS.card, flexShrink: 1, minWidth: 200 },
  searchInput: { flex: 1, fontFamily: FONTS.regular, fontSize: 13, color: COLORS.foreground, paddingVertical: 8 },
  select: { minHeight: TOUCH_MIN, borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.sm + 1, paddingHorizontal: 11, backgroundColor: COLORS.card, flexDirection: "row", alignItems: "center", gap: 8 },
  compact: { minHeight: 40 },
  selectText: { flex: 1, fontFamily: FONTS.regular, fontSize: 13, color: COLORS.foreground },
  opt: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 12, paddingHorizontal: 10, borderRadius: RADIUS.md, minHeight: TOUCH_MIN },
  optOn: { backgroundColor: COLORS.accent },
  optText: { ...TYPOGRAPHY.body, color: COLORS.foreground },
  optSub: { ...TYPOGRAPHY.tiny, color: COLORS.mutedForeground },
  seg: { flexDirection: "row", flexWrap: "wrap", padding: 3, borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.sm + 1, backgroundColor: COLORS.background, gap: 2, alignSelf: "flex-start", maxWidth: "100%", flexShrink: 1 },
  segItem: { paddingHorizontal: 11, paddingVertical: 7, borderRadius: RADIUS.sm - 1, minHeight: 32, justifyContent: "center" },
  segOn: { backgroundColor: COLORS.card },
  segText: { fontFamily: FONTS.regular, fontSize: 12, color: COLORS.mutedForeground },
  segTextOn: { fontFamily: FONTS.semibold, color: COLORS.primary },
});
