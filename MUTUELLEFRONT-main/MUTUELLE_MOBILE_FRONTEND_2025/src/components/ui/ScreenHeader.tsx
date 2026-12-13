import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { COLORS, SPACING, BORDER_RADIUS, FONT_SIZES, FONT_WEIGHTS } from "../../constants/config";

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  colors?: [string, string];
  showBackButton?: boolean;
  onBackPress?: () => void;
  rightComponent?: React.ReactNode;
  children?: React.ReactNode;
  centerTitle?: boolean;
  /**
   * tab   : écran racine d'un onglet → pas de bouton retour par défaut ;
   * stack : écran empilé → bouton retour par défaut (comportement historique).
   */
  variant?: "tab" | "stack";
  /** Badge ou élément affiché sous le titre (ex. StatusBadge). */
  badge?: React.ReactNode;
}

export const ScreenHeader: React.FC<ScreenHeaderProps> = ({
  title,
  subtitle,
  icon,
  colors = [COLORS.primary, COLORS.accent],
  variant = "stack",
  showBackButton = variant === "stack",
  badge,
  onBackPress,
  rightComponent,
  children,
  centerTitle = false,
}) => {
  const navigation = useNavigation();

  const handleBack = () => {
    if (onBackPress) {
      onBackPress();
    } else if (navigation.canGoBack()) {
      navigation.goBack();
    }
  };

  return (
    <LinearGradient
      colors={colors}
      style={styles.header}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
    >
      <View style={styles.headerTop}>
        {showBackButton ? (
          <TouchableOpacity
            style={styles.backButton}
            onPress={handleBack}
            accessibilityRole="button"
            accessibilityLabel="Retour"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="arrow-back" size={24} color="white" />
          </TouchableOpacity>
        ) : (
          <View style={styles.headerSpacer} />
        )}

        <View style={[styles.headerTitleContainer, centerTitle && styles.centerTitle]}>
          {icon && <Ionicons name={icon} size={24} color="white" style={styles.headerIcon} />}
          <View style={centerTitle ? { alignItems: "center" } : { flex: 1 }}>
            <Text style={styles.headerTitle}>{title}</Text>
            {subtitle && <Text style={styles.headerSubtitle}>{subtitle}</Text>}
            {badge ? <View style={styles.badge}>{badge}</View> : null}
          </View>
        </View>

        {rightComponent ? (
          rightComponent
        ) : (
          <View style={styles.headerSpacer} />
        )}
      </View>

      {children && <View style={styles.childrenContainer}>{children}</View>}
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.md,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  headerTop: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    marginTop: 20,
    marginBottom: SPACING.sm,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: SPACING.sm,
  },
  headerSpacer: {
    width: 44,
  },
  headerTitleContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  centerTitle: {
    justifyContent: "center",
  },
  headerIcon: {
    marginRight: SPACING.sm,
  },
  headerTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: FONT_WEIGHTS.bold,
    color: "white",
  },
  headerSubtitle: {
    fontSize: FONT_SIZES.sm,
    color: "rgba(255,255,255,0.8)",
    marginTop: 2,
  },
  badge: {
    marginTop: SPACING.xs,
    alignSelf: "flex-start",
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.full,
  },
  childrenContainer: {
    marginTop: SPACING.md,
  },
});
