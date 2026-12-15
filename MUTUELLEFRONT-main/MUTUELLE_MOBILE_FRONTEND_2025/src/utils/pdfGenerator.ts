/**
 * Export imprimable des bilans — lot L12 (BF-14).
 *
 * Le document est produit par le serveur, sur la route
 * GET /api/bilan/{portee}/{id}/export. Le client ne compose aucun total et
 * n'invente aucune valeur : il récupère le document tel quel, puis l'imprime
 * ou le partage avec les outils du téléphone.
 *
 * Cette fonction remplace la neutralisation précédente, qui affichait
 * « Non disponible avec cette base réelle » faute d'endpoint côté serveur.
 */
import { Alert, Platform } from "react-native";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";

import { fetchExportBilan } from "../services/bilan.service";
import type { PorteeBilan } from "../types/bilan.types";

/** Message d'erreur lisible, sans détail technique inutile pour l'utilisateur. */
const messageErreur = (erreur: any): string => {
  const statut = erreur?.response?.status;
  const code = erreur?.response?.data?.code;

  if (statut === 403) return "Votre rôle ne permet pas d'exporter ce bilan.";
  if (statut === 404) return "Le bilan demandé n'existe pas dans la base.";
  if (code) return String(erreur?.response?.data?.message ?? code);
  return erreur?.message ?? "L'export du bilan a échoué.";
};

/**
 * Récupère le bilan imprimable auprès du serveur et ouvre l'impression.
 * Retourne true seulement si le document a effectivement été produit.
 */
export const exportBilan = async (
  portee: PorteeBilan,
  id?: string
): Promise<boolean> => {
  try {
    const document = await fetchExportBilan(portee, id);

    if (Platform.OS === "web") {
      // Sur le web, l'aperçu d'impression du navigateur suffit.
      await Print.printAsync({ html: document });
      return true;
    }

    const { uri } = await Print.printToFileAsync({ html: document });

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, {
        mimeType: "application/pdf",
        dialogTitle: "Bilan de la mutuelle",
        UTI: "com.adobe.pdf",
      });
    } else {
      await Print.printAsync({ uri });
    }
    return true;
  } catch (erreur: any) {
    Alert.alert("Export du bilan", messageErreur(erreur));
    return false;
  }
};

/**
 * Point d'entrée conservé pour les écrans déjà en place.
 * L'ancien appel signalait l'export comme indisponible ; il appelle
 * maintenant la route d'export du serveur pour la portée correspondante.
 */
export const generateFinancialPDF = async (
  type: "session" | "exercise",
  item: any
): Promise<boolean> => {
  const portee: PorteeBilan = type === "session" ? "session" : "exercice";
  const id = item?.id ?? item?.identifiant;

  if (!id) {
    Alert.alert(
      "Export du bilan",
      "Sélectionnez la session ou l'exercice à exporter."
    );
    return false;
  }
  return exportBilan(portee, String(id));
};
