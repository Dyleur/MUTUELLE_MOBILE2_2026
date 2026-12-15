import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { AsyncContent, Badge, Banner, Button, DataTable, InfoBox, Panel, PanelHeading, ScreenHeader } from "../../components/ui";
import { Page } from "../../components/layout/Page";
import { COLORS, TYPOGRAPHY } from "../../theme/tokens";
import { exercicesApi } from "../../services/api";
import { useOperation } from "../common";
import type { Exercice } from "../../types";
import { date } from "../../utils/format";

/**
 * Exercices (L6) : GET /api/exercices, GET /api/exercices/en-cours, POST ouvrir, ouvrir-force, cloturer.
 * Les reports et le renflouement sont calculés par le serveur ; la simulation de clôture n'est pas encore servie.
 */
export default function ExercicesScreen({ breadcrumb }: { breadcrumb: string[] }) {
  const list = useQuery({ queryKey: ["exercices"], queryFn: exercicesApi.lister });
  const enCours = useQuery({ queryKey: ["exercice-en-cours"], queryFn: exercicesApi.enCours, retry: 0 });
  const op = useOperation();
  const rows = (list.data ?? []).slice().sort((a, b) => (b.dateOuverture ?? "").localeCompare(a.dateOuverture ?? ""));
  const open = !!enCours.data;

  return (
    <Page>
      <ScreenHeader variant="stack" breadcrumb={breadcrumb} eyebrow="EXERCICES & SESSIONS" title="Exercices"
        subtitle="Organisez et suivez les exercices annuels de votre mutuelle."
        actions={op.canWrite ? (open
          ? <Button title="Clôturer l'exercice" icon="lock" variant="danger" onPress={() => op.ask({
              title: "Clôturer l'exercice", destructive: true,
              message: "Opération irréversible : le serveur calcule le renflouement, reporte les soldes et dettes non soldés vers l'exercice suivant, puis fige l'exercice.",
              details: [{ label: "Exercice ouvert le", value: date(enCours.data?.dateOuverture) }],
              run: exercicesApi.cloturer, success: "Exercice clôturé" })} />
          : <>
              <Button title="Ouvrir un exercice" icon="unlock" onPress={() => op.ask({ title: "Ouvrir un nouvel exercice", message: "Le serveur refuse si un exercice est déjà en cours.", run: exercicesApi.ouvrir, success: "Exercice ouvert" })} />
              <Button title="Ouverture forcée" icon="alert-triangle" variant="secondary" onPress={() => op.ask({ title: "Ouverture forcée", destructive: true, message: "Opération sensible, journalisée par le serveur. À n'utiliser qu'en cas de besoin.", run: exercicesApi.ouvrirForce, success: "Exercice ouvert (forcé)" })} />
            </>) : <Badge label="Lecture seule" tone="info" />} />
      <Banner icon="calendar" eyebrow="Exercice en cours" title={enCours.data ? `Ouvert le ${date(enCours.data.dateOuverture)}` : enCours.isLoading ? "…" : "Aucun exercice en cours"}
        text={enCours.data ? `Statut : ${enCours.data.statut}` : undefined} />
      <InfoBox style={{ marginTop: 16 }}>La simulation de clôture sera proposée dès que la route GET /api/exercices/{"{id}"}/cloture-simulation sera servie.</InfoBox>
      <Panel>
        <PanelHeading title="Historique des exercices" subtitle="Lus sur le serveur." />
        <AsyncContent isLoading={list.isLoading} error={list.error} onRetry={() => list.refetch()} isEmpty={rows.length === 0} emptyTitle="Aucun exercice">
          <DataTable<Exercice>
            rows={rows} keyOf={(e) => e.id}
            columns={[
              { key: "o", title: "Ouverture", flex: 1, render: (e) => date(e.dateOuverture) },
              { key: "f", title: "Fermeture", flex: 1, render: (e) => date(e.dateFermeture) },
              { key: "s", title: "Statut", flex: 1, render: (e) => <Badge label={e.statut === "en cours" ? "En cours" : e.statut === "ferme" ? "Clôturé" : e.statut} tone={e.statut === "en cours" ? "good" : "neutral"} /> },
            ]}
          />
        </AsyncContent>
      </Panel>
      {op.element}
    </Page>
  );
}

const styles = StyleSheet.create({ muted: { ...TYPOGRAPHY.small, color: COLORS.mutedForeground } });
