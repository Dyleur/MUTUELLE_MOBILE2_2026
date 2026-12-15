import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { COLORS, FONTS, RADIUS, TYPOGRAPHY, withAlpha } from "../../theme/tokens";
import { Icon, IconName } from "./Icon";

/** .welcome-banner du design, avec ses anneaux décoratifs. */
export const Banner: React.FC<{ icon?: IconName; title: string; text?: string; linkLabel?: string; onLink?: () => void; eyebrow?: string }> = ({
  icon = "heart", title, text, linkLabel, onLink, eyebrow,
}) => (
  <View style={styles.banner}>
    <View style={styles.rings} pointerEvents="none" />
    <View style={styles.rings2} pointerEvents="none" />
    <View style={styles.symbol}><Icon name={icon} size={26} color={COLORS.bannerInk} /></View>
    <View style={styles.flex}>
      {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
      <Text style={styles.title}>{title}</Text>
      {text ? <Text style={styles.text}>{text}</Text> : null}
    </View>
    {linkLabel && onLink ? (
      <Pressable onPress={onLink} style={styles.link} accessibilityRole="link">
        <Text style={styles.linkText}>{linkLabel}</Text>
        <Icon name="arrow-up-right" size={15} color={COLORS.bannerInk} />
      </Pressable>
    ) : null}
  </View>
);

const styles = StyleSheet.create({
  flex: { flex: 1 },
  banner: {
    backgroundColor: COLORS.banner, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: withAlpha(COLORS.primary, "1A"),
    minHeight: 96, padding: 23, flexDirection: "row", alignItems: "center", gap: 17, overflow: "hidden", flexWrap: "wrap",
  },
  rings: { position: "absolute", right: -60, top: -70, width: 220, height: 220, borderRadius: 110, borderWidth: 26, borderColor: withAlpha(COLORS.card, "40") },
  rings2: { position: "absolute", right: 60, bottom: -110, width: 180, height: 180, borderRadius: 90, borderWidth: 18, borderColor: withAlpha(COLORS.card, "2E") },
  symbol: { width: 48, height: 48, borderRadius: 12, backgroundColor: withAlpha(COLORS.card, "73"), alignItems: "center", justifyContent: "center" },
  eyebrow: { ...TYPOGRAPHY.small, color: withAlpha(COLORS.bannerInk, "C7") },
  title: { fontFamily: FONTS.semibold, fontSize: 17, letterSpacing: -0.4, color: COLORS.bannerInk },
  text: { ...TYPOGRAPHY.small, color: withAlpha(COLORS.bannerInk, "C7"), marginTop: 6 },
  link: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44 },
  linkText: { fontFamily: FONTS.semibold, fontSize: 12, color: COLORS.bannerInk },
});
