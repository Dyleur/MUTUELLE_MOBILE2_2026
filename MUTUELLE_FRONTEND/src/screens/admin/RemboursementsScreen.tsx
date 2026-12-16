import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { AmountText, AsyncContent, Badge, Button, DataTable, KeyValue, MemberCell, Modal, Option, Panel, PanelHeading, ScreenHeader, Select, TextField } from "../../components/ui";
import { Page } from "../../components/layout/Page";
import { COLORS, TYPOGRAPHY } from "../../theme/tokens";
import { pretsApi, remboursementsApi } from "../../services/api";
import { parseAmount, useOperation } from "../common";
import type { Remboursement } from "../../types";
import { STATUT_REMBOURSEMENT_LABELS, amount, date, dateTime, fcfa, fullName } from "../../utils/format";

/**
 * Remboursements (L8) : GET /api/remboursements/en-attente, POST /api/remboursements,
 * POST /api/remboursements/{id}/valider|refuser. Le reste dû est recalculé par le serveur.
 */
export default function RemboursementsScreen({ breadcrumb }: { breadcrumb: string[] }) {
  const attente = useQuery({ queryKey: ["remboursements", "en-attente"], queryFn: remboursementsApi.enAttente });
  const prets = useQuery({ queryKey: ["prets"], queryFn: pretsApi.lister });
  const [sel, setSel] = useState<Remboursement | null>(null);
  const [form, setForm] = useState(false);
  const op = useOperation();
  const rows = attente.data ?? [];

  const decide = (r: Remboursement, ok: boolean) => {
    setSel(null);
    op.ask({ title: ok ? "Valider le remboursement" : "Refuser le remboursement", destructive: !ok,
      message: ok ? "Le reste à rembourser de l'emprunt sera diminué d'autant." : "Aucun montant ne sera imputé.",
      details: [{ label: "Membre", value: fullName(r.pret?.membre) }, { label: "Montant", value: fcfa(r.montant) }],
      run: () => (ok ? remboursementsApi.valider(r.id) : remboursementsApi.refuser(r.id)), success: ok ? "Remboursement validé" : "Remboursement refusé" });
  };

  const pretOptions: Option[] = (prets.data ?? []).filter((p) => p.statut !== "rembourse")
    .map((p) => ({ value: p.id, label: `${fullName(p.membre)} — ${fcfa(p.montant)}`, sub: `Prêt du ${date(p.datePret)} · à rembourser ${fcfa(p.montantARembourser)}` }));

  return (
    <Page>
      <ScreenHeader variant="stack" breadcrumb={breadcrumb} eyebrow="GESTION DE LA MUTUELLE" title="Remboursements"
        subtitle="Chaque remboursement est rattaché à son prêt et validé."
        actions={op.canWrite ? <Button title="Enregistrer un remboursement" icon="plus" onPress={() => setForm(true)} /> : <Badge label="Lecture seule" tone="info" />} />
      <Panel>
        <PanelHeading title="Remboursements à valider" subtitle="En attente de décision." />
        <AsyncContent isLoading={attente.isLoading} error={attente.error} onRetry={() => attente.refetch()} isEmpty={rows.length === 0} emptyTitle="Aucun remboursement en attente">
          <DataTable<Remboursement>
            rows={rows} keyOf={(r) => r.id} onRowPress={setSel}
            columns={[
              { key: "m", title: "Membre", flex: 2, render: (r) => <MemberCell first={r.pret?.membre?.prenom} last={r.pret?.membre?.nom} sub={dateTime(r.dateRemboursement)} id={r.pret?.membre?.id} /> },
              { key: "p", title: "Prêt", flex: 1.3, render: (r) => r.pret ? `${amount(r.pret.montant)} FCFA du ${date(r.pret.datePret)}` : "—" },
              { key: "a", title: "Montant", flex: 1.1, align: "right", render: (r) => <AmountText text={amount(r.montant)} direction="in" /> },
              { key: "s", title: "Statut", flex: 1, render: (r) => <Badge label={STATUT_REMBOURSEMENT_LABELS[r.statut ?? ""] ?? r.statut ?? "—"} tone="warning" /> },
            ]}
          />
        </AsyncContent>
      </Panel>
      {sel ? (
        <Modal visible title="Remboursement" onClose={() => setSel(null)}>
          <KeyValue label="Membre" value={fullName(sel.pret?.membre)} />
          <KeyValue label="Montant" value={fcfa(sel.montant)} strong />
          <KeyValue label="Date" value={dateTime(sel.dateRemboursement)} />
          {sel.pret ? <KeyValue label="Prêt concerné" value={`${fcfa(sel.pret.montant)} · échéance ${date(sel.pret.dateEcheance)}`} /> : null}
          {op.canWrite ? (
            <View style={styles.actions}>
              <Button title="Refuser" variant="secondary" onPress={() => decide(sel, false)} style={{ flex: 1 }} />
              <Button title="Valider" icon="check" onPress={() => decide(sel, true)} style={{ flex: 1 }} />
            </View>
          ) : null}
        </Modal>
      ) : null}
      {form ? <RembForm options={pretOptions} onClose={() => setForm(false)} onSubmit={(pretId, montant, label) => {
        setForm(false);
        op.ask({ title: "Enregistrer le remboursement", details: [{ label: "Prêt", value: label }, { label: "Montant", value: fcfa(montant) }],
          run: () => remboursementsApi.creer(pretId, montant), success: "Remboursement enregistré", successMessage: "Il est en attente de validation." });
      }} /> : null}
      {op.element}
    </Page>
  );
}

const RembForm: React.FC<{ options: Option[]; onClose: () => void; onSubmit: (pretId: string, montant: number, label: string) => void }> = ({ options, onClose, onSubmit }) => {
  const [pretId, setPretId] = useState("");
  const [raw, setRaw] = useState("");
  const [err, setErr] = useState<string | null>(null);
  return (
    <Modal visible title="Enregistrer un remboursement" onClose={onClose}>
      <Text style={styles.muted}>Le montant ne peut pas dépasser le reste à rembourser.</Text>
      <Select label="Prêt en cours" value={pretId} onChange={setPretId} options={options} placeholder="Choisir un prêt" />
      <TextField label="Montant (FCFA)" value={raw} onChangeText={setRaw} keyboardType="numeric" error={err} />
      <Button title="Vérifier" iconRight="arrow-up-right" fullWidth style={{ marginTop: 22 }} onPress={() => {
        const n = parseAmount(raw);
        if (!pretId) return setErr("Choisissez un prêt.");
        if (n === null) return setErr("Saisissez un montant positif.");
        onSubmit(pretId, n, options.find((o) => o.value === pretId)?.label ?? "");
      }} />
    </Modal>
  );
};

const styles = StyleSheet.create({
  actions: { flexDirection: "row", gap: 10, marginTop: 20 },
  muted: { ...TYPOGRAPHY.small, color: COLORS.mutedForeground },
});
