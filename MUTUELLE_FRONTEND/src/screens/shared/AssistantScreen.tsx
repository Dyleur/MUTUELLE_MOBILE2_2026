import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Banner, Button, Icon, InfoBox, Panel, PanelHeading, PendingContractBadge, ScreenHeader, TextField } from "../../components/ui";
import { Page } from "../../components/layout/Page";
import { COLORS, FONTS, TYPOGRAPHY } from "../../theme/tokens";
import { ROUTES, isServed } from "../../api/contract";
import { useSession } from "../../session/SessionContext";

/**
 * Assistant conversationnel (L14) — point d'entrée dans les trois espaces.
 * Le relais serveur (/api/assistant/etat, /api/assistant/message) n'est pas servi par le backend connecté :
 * l'état est affiché honnêtement, aucune clé ni service externe n'est intégré à l'application.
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
        <PanelHeading title="Conversation" subtitle={ready ? "En ligne" : "Le relais serveur de l'assistant n'est pas encore publié."} />
        <View style={styles.pad}>
          <InfoBox>
            <View style={{ flexDirection: "row", gap: 10, alignItems: "flex-start" }}>
              <Icon name="info" size={18} color={COLORS.primary} />
              <Text style={[TYPOGRAPHY.small, { color: COLORS.primary, flex: 1 }]}>
                L'assistant s'activera dès que le backend commun servira {ROUTES.assistantEtat.path} et {ROUTES.assistantMessage.path} (lot L14).
                La clé du service reste sur le serveur : elle n'est jamais intégrée à l'application.
              </Text>
            </View>
          </InfoBox>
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
