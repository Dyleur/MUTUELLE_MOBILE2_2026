import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Banner, Button, Icon, InfoBox, Panel, PanelHeading, PendingContractBadge, ScreenHeader, TextField } from "../../components/ui";
import { Page } from "../../components/layout/Page";
import { COLORS, FONTS, TYPOGRAPHY } from "../../theme/tokens";
import { isServed } from "../../api/contract";
import { useSession } from "../../session/SessionContext";

/**
 * Assistant conversationnel (L14) — point d'entrée dans les trois espaces.
 * Tant que le backend ne sert pas /api/assistant/etat et /api/assistant/message, l'écran affiche
 * seulement le badge « En attente de contrat ». Aucune clé ni service externe dans l'application.
 */
export default function AssistantScreen() {
  const { espace } = useSession();
  const ready = isServed("assistantEtat") && isServed("assistantMessage");
  return (
    <Page>
      <ScreenHeader breadcrumb={[espace === "membre" ? "Espace membre" : espace === "dashboard" ? "Tableau de bord" : "Espace administration", "Assistant"]}
        eyebrow="ASSISTANT DE LA MUTUELLE" title="Assistant" subtitle="Posez vos questions sur la mutuelle, vos cotisations et vos opérations."
        actions={ready ? undefined : <PendingContractBadge />} />
      <Banner icon="message-circle" title="Une question sur la mutuelle ?" text="L'assistant répondra à partir des règles de la mutuelle et de votre dossier." />
      <Panel style={{ marginTop: 16 }}>
        <PanelHeading title="Conversation" subtitle={ready ? "En ligne" : "Bientôt disponible."} />
        <View style={styles.pad}>
          {ready ? null : (
            <InfoBox>
              <View style={{ flexDirection: "row", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                <Icon name="info" size={18} color={COLORS.primary} />
                <Text style={[TYPOGRAPHY.small, { color: COLORS.primary, flex: 1, minWidth: 160 }]}>L'assistant sera bientôt disponible.</Text>
                <PendingContractBadge />
              </View>
            </InfoBox>
          )}
          <TextField label="Votre question" editable={ready} placeholder="Ex. : quel est le montant de la solidarité ?" />
          <Button title="Envoyer" icon="send" onPress={() => {}} disabled={!ready} style={{ marginTop: 14, alignSelf: "flex-end" }} />
          <Text style={styles.suggest}>Exemples : « Quel est mon solde d'épargne ? » · « Comment fonctionne le renflouement ? »</Text>
        </View>
      </Panel>
    </Page>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: 21, paddingBottom: 21 },
  suggest: { fontFamily: FONTS.regular, fontSize: 11, color: COLORS.mutedForeground, marginTop: 16 },
});
