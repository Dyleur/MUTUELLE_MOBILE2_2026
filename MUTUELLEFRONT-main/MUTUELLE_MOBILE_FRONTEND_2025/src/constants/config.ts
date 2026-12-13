// Paramètres globaux de l'application (front uniquement)
// La source de vérité est `USE_REAL_WEB_BACKEND` dans constants/api.ts.
export const IS_MOCK_MODE = false;

export const COLORS = {
  // Couleurs principales
  primary: "#2563EB",         // Bleu principal
  primaryDark: "#1D4ED8",     // Bleu foncé (pour gradients et hover)
  primaryLight: "#60A5FA",    // Bleu clair (pour backgrounds subtils)

  shadowLight: "#F1F5F9",
  backgroundLight: "#F1F5F9",
  // Fond et surfaces
  background: "#FFFFFF",      // Fond blanc principal
  surface: "#F8FAFC",        // Surface légèrement grise (cards, inputs)
  surfaceSecondary: "#F1F5F9", // Surface secondaire

  // Couleurs secondaires
  accent: "#1E40AF",         // Bleu foncé pour accents

  // Nuances de gris
  greyLight: "#F1F5F9",      // Gris très clair
  greyMedium: "#CBD5E1",     // Gris moyen
  grey: "#b4bcc7",           // Gris standard
  greyDark: "#64748B",       // Gris foncé

  // Textes
  text: "#22223B",           // Texte principal (foncé)
  textDark: "#1E293B",       // Texte très sombre
  textSecondary: "#64748B",  // Texte secondaire (gris moyen)
  textLight: "#94A3B8",      // Texte clair (placeholders, labels subtils)
  textInverse: "#FFFFFF",    // Texte blanc (sur fonds colorés)

  // États et feedback
  error: "#DC2626",          // Rouge pour erreurs
  errorLight: "#f16060",
  success: "#059669",        // Vert pour succès
  warning: "#D97706",        // Orange pour avertissements
  info: "#2563EB",           // Bleu pour informations

  // Bordures
  border: "#E2E8F0",         // Bordure standard
  borderLight: "#F1F5F9",    // Bordure très claire
  borderDark: "#CBD5E1",     // Bordure plus marquée

  // Statuts spécifiques mutuelle
  statusGreen: "#10B981",    // Vert pour "en règle"
  statusRed: "#EF4444",      // Rouge pour "non en règle"
  statusOrange: "#F59E0B",   // Orange pour "suspendu" ou "en retard"

  // Overlays et ombres
  overlay: "rgba(0, 0, 0, 0.5)",           // Overlay modal
  overlayLight: "rgba(0, 0, 0, 0.2)",      // Overlay léger
  shadow: "rgba(0, 0, 0, 0.1)",            // Ombre standard
  shadowDark: "rgba(0, 0, 0, 0.25)",       // Ombre marquée

  // Couleurs avec transparence (pour backgrounds subtils)
  primaryWithOpacity: (opacity: number) => `rgba(37, 99, 235, ${opacity})`,
  successWithOpacity: (opacity: number) => `rgba(5, 150, 105, ${opacity})`,
  errorWithOpacity: (opacity: number) => `rgba(220, 38, 38, ${opacity})`,
  warningWithOpacity: (opacity: number) => `rgba(217, 119, 6, ${opacity})`,

  // Fonds d'état (badges, bandeaux, cartes d'alerte) — remplacent #ECFDF5, #FEF2F2, #FFFBEB, #EFF6FF…
  successBg: "#ECFDF5",
  errorBg: "#FEF2F2",
  warningBg: "#FFFBEB",
  infoBg: "#EFF6FF",
};

/**
 * Couleurs d'identité et dégradés décoratifs (voir docs/GUIDE_MIGRATION_ECRANS.md §3).
 * Réservées aux icônes, en-têtes et cartes de module ; jamais pour un état (succès, erreur…).
 * La couleur d'un module se lit de préférence dans `navigation/featureRegistry.ts` (getFeature(key).color).
 */
export const ACCENTS = {
  indigo: "#4361EE",
  azure: "#3A86FF",
  violet: "#7209B7",
  violetLight: "#9D4EDD",
  deepIndigo: "#3A0CA3",
  magenta: "#B5179E",
  rose: "#F72585",
  pink: "#EC4899",
  pinkDark: "#DB2777",
  purple: "#8B5CF6",
  purpleDark: "#7C3AED",
  teal: "#38A3A5",
  mint: "#57CC99",
  orange: "#F77F00",
  cyan: "#4CC9F0",
  sky: "#0EA5E9",
  ocean: "#0891B2",
  red: "#E63946",
};

// Gradients prédéfinis
export const GRADIENTS = {
  primary: [COLORS.primary, COLORS.primaryDark],
  header: [COLORS.primary, COLORS.accent],
  card: [COLORS.background, COLORS.surface],
  success: [COLORS.success, "#047857"],
  error: [COLORS.error, "#B91C1C"],
};

export  const GOLDEN_THEME = {
    primary: "#F59E0B",    // Amber 500
    secondary: "#D97706",  // Amber 600
    accent: "#FBBF24",     // Amber 400
    background: "#FFFBEB", // Amber 50
    surface: "#FFFFFF",
    text: "#78350F",       // Amber 900
    textLight: "#6B7280",
    textSecondary: "#a9b2c4",
    border: "#FEF3C7",     // Amber 100
  };

const IS_DEV = process.env.NODE_ENV !== 'production';

export const GEMINI_CONFIG = {
  API_KEY: IS_DEV
    ? process.env.EXPO_PUBLIC_GEMINI_API_KEY_DEV   // Expo Go / dev
    : process.env.EXPO_PUBLIC_API_KEY, // TODO: Configurer la clé d'API
  // Utilisation de gemini-pro car gemini-1.5-flash retourne 404
  MODEL: "gemini-2.5-flash",
};

export const PIN_LENGTH = 4;
export const DEFAULT_SESSION_AGAPE = 45000;
export const SESSION_LIMIT_PER_MONTH = 1;

export const DATE_FORMATS = {
  api: "YYYY-MM-DD",
  display: "DD/MM/YYYY",
};

export const PAGINATION = {
  pageSize: 20,
};

export const ASYNC_STORAGE_KEYS = {
  accessToken: "mutuelle_access_token",
  refreshToken: "mutuelle_refresh_token",
  currentUser: "mutuelle_current_user",
  pin: "mutuelle_pin",
  config: "mutuelle_config",
  appContext: "mutuelle_app_context",
};

// Dimensions et espacements
export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const BORDER_RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  full: 9999,
};

export const FONT_SIZES = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 20,
  xxl: 24,
  xxxl: 28,
  display: 32,
};

export const FONT_WEIGHTS = {
  light: '300' as const,
  normal: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
  heavy: '800' as const,
};

// ─── Design system (ajouts purs, voir docs/DESIGN_SYSTEM.md) ─────────────────

/** Combinaisons typographiques de référence. */
export const TYPOGRAPHY = {
  display: { fontSize: FONT_SIZES.display, fontWeight: FONT_WEIGHTS.heavy, lineHeight: 40 },
  title: { fontSize: FONT_SIZES.xl, fontWeight: FONT_WEIGHTS.bold, lineHeight: 28 },
  subtitle: { fontSize: FONT_SIZES.lg, fontWeight: FONT_WEIGHTS.semibold, lineHeight: 24 },
  body: { fontSize: FONT_SIZES.md, fontWeight: FONT_WEIGHTS.normal, lineHeight: 22 },
  bodyStrong: { fontSize: FONT_SIZES.md, fontWeight: FONT_WEIGHTS.semibold, lineHeight: 22 },
  caption: { fontSize: FONT_SIZES.sm, fontWeight: FONT_WEIGHTS.normal, lineHeight: 20 },
  label: { fontSize: FONT_SIZES.xs, fontWeight: FONT_WEIGHTS.semibold, lineHeight: 16 },
};

/** Taille minimale d'une cible tactile (accessibilité). */
export const TOUCH_MIN = 44;

/** Points de rupture responsive (largeur de fenêtre, en dp). */
export const BREAKPOINTS = {
  compact: 360,
  tablet: 600,
  desktop: 900,
};

/** Ombres normalisées. */
export const SHADOWS = {
  card: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  raised: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 6,
  },
};
