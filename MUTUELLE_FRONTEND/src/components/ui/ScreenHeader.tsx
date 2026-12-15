import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { COLORS, FONTS, TYPOGRAPHY } from "../../theme/tokens";
import { useResponsive } from "../../theme/useResponsive";
import { Icon } from "./Icon";

export interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  /** Fil d'Ariane (.breadcrumb) : « Espace administration › Membres ». */
  breadcrumb?: string[];
  /** stack : bouton retour ; tab : écran de premier niveau. */
  variant?: "stack" | "tab";
  actions?: React.ReactNode;
  live?: boolean;
}

/** .breadcrumb + .page-heading du design. */
export const ScreenHeader: React.FC<ScreenHeaderProps> = ({ title, subtitle, eyebrow, breadcrumb, variant = "tab", actions, live }) => {
  const navigation = useNavigation();
  const { isPhone } = useResponsive();
  const canBack = variant === "stack" && navigation.canGoBack();
  return (
    <View style={styles.wrap}>
      <View style={styles.crumbRow}>
        {canBack ? (
          <Pressable onPress={() => navigation.goBack()} style={styles.back} accessibilityRole="button" accessibilityLabel="Retour">
            <Icon name="arrow-left" size={16} color={COLORS.primary} />
            <Text style={styles.backText}>Retour</Text>
          </Pressable>
        ) : null}
        {breadcrumb?.length ? (
          <View style={styles.crumbs}>
            {breadcrumb.map((b, i) => (
              <React.Fragment key={`${b}-${i}`}>
                {i > 0 ? <Icon name="chevron-right" size={12} color={COLORS.mutedForeground} /> : null}
                <Text style={[styles.crumb, i === breadcrumb.length - 1 && { color: COLORS.foreground }]} numberOfLines={1}>{b}</Text>
              </React.Fragment>
            ))}
          </View>
        ) : null}
      </View>
      <View style={[styles.heading, isPhone && styles.headingPhone]}>
        <View style={styles.flex}>
          {eyebrow ? (
            <View style={styles.eyebrowRow}>
              {live ? <View style={styles.dot} /> : null}
              <Text style={styles.eyebrow}>{eyebrow}</Text>
            </View>
          ) : null}
          <Text style={styles.h1} accessibilityRole="header">{title}</Text>
          {subtitle ? <Text style={styles.sub}>{subtitle}</Text> : null}
        </View>
        {actions ? <View style={styles.actions}>{actions}</View> : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  wrap: { marginBottom: 22 },
  crumbRow: { flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 14, flexWrap: "wrap" },
  back: { flexDirection: "row", alignItems: "center", gap: 5, minHeight: 36, paddingRight: 6 },
  backText: { fontFamily: FONTS.medium, fontSize: 12, color: COLORS.primary },
  crumbs: { flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 1 },
  crumb: { ...TYPOGRAPHY.small, color: COLORS.mutedForeground },
  heading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 20 },
  headingPhone: { flexDirection: "column", alignItems: "flex-start", gap: 14 },
  eyebrowRow: { flexDirection: "row", alignItems: "center", gap: 7, marginBottom: 10 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.primary },
  eyebrow: { ...TYPOGRAPHY.eyebrow, color: COLORS.primary },
  h1: { ...TYPOGRAPHY.h1, color: COLORS.foreground },
  sub: { ...TYPOGRAPHY.small, color: COLORS.mutedForeground, marginTop: 8 },
  actions: { flexDirection: "row", gap: 10, flexWrap: "wrap", alignItems: "center" },
});
