import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, SPACING, BORDER_RADIUS, TYPOGRAPHY } from "../../constants/config";
import {
  classifyServerError,
  ClassifiedError,
  ServerErrorKind,
} from "../../utils/classifyServerError";
import OperationResultModal from "./OperationResultModal";
import { Button } from "./Button";

const KIND_STYLE: Record<ServerErrorKind, { color: string; icon: keyof typeof Ionicons.glyphMap }> = {
  invalid: { color: COLORS.warning, icon: "create-outline" },
  business: { color: COLORS.error, icon: "close-circle-outline" },
  forbidden: { color: COLORS.statusOrange, icon: "lock-closed-outline" },
  outage: { color: COLORS.greyDark, icon: "cloud-offline-outline" },
};

export interface ServerErrorViewProps {
  /** Erreur brute (rejet de l'intercepteur, Error…) ou déjà classée. */
  error: unknown;
  /**
   * inline : sous un formulaire ;
   * block  : remplace le contenu d'un écran / d'un onglet ;
   * modal  : fenêtre de résultat (délègue à OperationResultModal).
   */
  mode?: "inline" | "block" | "modal";
  /** Titre contextuel (ex. « Dépôt impossible ») ; sinon titre de la catégorie. */
  title?: string;
  onRetry?: () => void;
  /** Obligatoire en mode modal. */
  onClose?: () => void;
  visible?: boolean;
}

/**
 * Composant UNIQUE d'affichage d'erreur serveur.
 * Distingue entrée invalide, refus métier, droit insuffisant et panne.
 */
export const ServerErrorView: React.FC<ServerErrorViewProps> = ({
  error,
  mode = "block",
  title,
  onRetry,
  onClose,
  visible = true,
}) => {
  if (!error) return null;
  const e: ClassifiedError = classifyServerError(error);
  const s = KIND_STYLE[e.kind];
  const showRetry = !!onRetry && (e.retryable || mode === "block");

  if (mode === "modal") {
    const details = e.fieldErrors.length ? `\n• ${e.fieldErrors.join("\n• ")}` : "";
    return (
      <OperationResultModal
        visible={visible}
        type="error"
        title={title || e.title}
        message={`${e.message}${details}`}
        onClose={onClose ?? (() => {})}
        onRetry={e.retryable ? onRetry : undefined}
      />
    );
  }

  if (mode === "inline") {
    return (
      <View
        style={[styles.inline, { borderColor: `${s.color}55`, backgroundColor: `${s.color}12` }]}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
      >
        <Ionicons name={s.icon} size={18} color={s.color} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.inlineTitle, { color: s.color }]}>{title || e.title}</Text>
          <Text style={styles.inlineMessage}>{e.message}</Text>
          {e.fieldErrors.map((f) => (
            <Text key={f} style={styles.inlineMessage}>• {f}</Text>
          ))}
        </View>
        {showRetry && <Button title="Réessayer" size="sm" variant="ghost" onPress={onRetry!} />}
      </View>
    );
  }

  return (
    <View style={styles.block} accessibilityRole="alert">
      <View style={[styles.iconCircle, { backgroundColor: `${s.color}1A` }]}>
        <Ionicons name={s.icon} size={36} color={s.color} />
      </View>
      <Text style={styles.blockTitle}>{title || e.title}</Text>
      <Text style={styles.blockMessage}>{e.message}</Text>
      {e.fieldErrors.map((f) => (
        <Text key={f} style={styles.blockMessage}>• {f}</Text>
      ))}
      {showRetry && <Button title="Réessayer" icon="refresh" onPress={onRetry!} style={{ marginTop: SPACING.md }} />}
    </View>
  );
};

const styles = StyleSheet.create({
  inline: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: SPACING.sm,
    padding: SPACING.sm + 4,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    marginVertical: SPACING.sm,
  },
  inlineTitle: { ...TYPOGRAPHY.label },
  inlineMessage: { ...TYPOGRAPHY.caption, color: COLORS.text },
  block: { alignItems: "center", paddingVertical: SPACING.xxl, paddingHorizontal: SPACING.xl },
  iconCircle: { width: 72, height: 72, borderRadius: 36, alignItems: "center", justifyContent: "center", marginBottom: SPACING.md },
  blockTitle: { ...TYPOGRAPHY.subtitle, color: COLORS.text, textAlign: "center" },
  blockMessage: { ...TYPOGRAPHY.caption, color: COLORS.textSecondary, textAlign: "center", marginTop: SPACING.xs },
});
