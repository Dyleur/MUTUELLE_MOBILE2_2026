import { useFonts } from "expo-font";
import { FONTS } from "./tokens";

/** Police Inter (licence SIL OFL, assets/fonts/OFL-Inter.txt), comme --font-sans du design. */
export function useAppFonts(): boolean {
  const [loaded, error] = useFonts({
    [FONTS.regular]: require("../../assets/fonts/Inter-Regular.ttf"),
    [FONTS.medium]: require("../../assets/fonts/Inter-Medium.ttf"),
    [FONTS.semibold]: require("../../assets/fonts/Inter-SemiBold.ttf"),
    [FONTS.bold]: require("../../assets/fonts/Inter-Bold.ttf"),
  });
  return loaded || !!error;
}
