import { useWindowDimensions } from "react-native";
import { BREAKPOINTS, SIDEBAR_WIDTH } from "./tokens";

/** Mêmes paliers que styles.css : < 700 téléphone (tiroir + onglets), < 960 tablette, ≥ 1500 large. */
export function useResponsive() {
  const { width, height } = useWindowDimensions();
  const isPhone = width < BREAKPOINTS.phone;
  const isTablet = !isPhone && width < BREAKPOINTS.tablet;
  const isLaptop = width < BREAKPOINTS.laptop;
  const isWide = width >= BREAKPOINTS.wide;
  const sidebarWidth = isPhone ? 0 : isTablet ? 200 : SIDEBAR_WIDTH;
  const contentWidth = width - sidebarWidth;
  /** Colonnes de la grille de chiffres clés (4 → 2 → 1). */
  const statColumns = contentWidth >= 900 ? 4 : contentWidth >= 420 ? 2 : 1;
  /** Deux colonnes (graphique + panneau) au-delà de 960. */
  const twoColumns = contentWidth >= 820;
  const pagePadding = isPhone ? 16 : isWide ? 34 : 24;
  return { width, height, isPhone, isTablet, isLaptop, isWide, sidebarWidth, contentWidth, statColumns, twoColumns, pagePadding };
}
