import { useWindowDimensions } from "react-native";
import { BREAKPOINTS, SPACING } from "../constants/config";

/**
 * Comportement responsive commun : catégorie de largeur, nombre de colonnes
 * conseillé pour les grilles et marge horizontale de page.
 */
export function useResponsive() {
  const { width, height } = useWindowDimensions();
  const isCompact = width < BREAKPOINTS.compact;
  const isTablet = width >= BREAKPOINTS.tablet;
  const isDesktop = width >= BREAKPOINTS.desktop;

  const gridColumns = isDesktop ? 4 : isTablet ? 3 : 2;
  const pagePadding = isCompact ? SPACING.sm : isTablet ? SPACING.xl : SPACING.md;
  /** Largeur maximale du contenu sur grands écrans (web/tablette). */
  const contentMaxWidth = isDesktop ? 1100 : undefined;

  return { width, height, isCompact, isTablet, isDesktop, gridColumns, pagePadding, contentMaxWidth };
}
