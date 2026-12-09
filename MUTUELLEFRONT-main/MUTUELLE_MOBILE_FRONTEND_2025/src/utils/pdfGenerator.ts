import { Alert } from "react-native";
import { STRINGS } from "../constants/strings";

/**
 * Le backend web réel n'expose aucun endpoint /api/bilan/* ni de génération
 * de PDF. L'export est signalé comme indisponible au lieu d'appeler une URL
 * inexistante ou d'embarquer un token périmé.
 */
export const generateFinancialPDF = async (
  _type: "session" | "exercise",
  _item: any
): Promise<boolean> => {
  Alert.alert("Export indisponible", STRINGS.notAvailableWithRealBackend);
  return false;
};
