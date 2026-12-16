import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { AsyncContent, Badge, Button, DataTable, InfoBox, KeyValue, Modal, Panel, PanelHeading, ScreenHeader, Select, TextField } from "../../components/ui";
import { Page } from "../../components/layout/Page";
import { COLORS, TYPOGRAPHY } from "../../theme/tokens";
import { aidesApi, membresApi, sortiesApi } from "../../services/api";
import { MemberPicker, parseAmount, useMembres, useOperation } from "../common";
import { SortiesPanel } from "./SortiesPanel";
import type { ParametresAide } from "../../types";
import { fcfa, fullName } from "../../utils/format";

/**
 * Assistance (L9) : types d'aide (GET/POST/PUT/DELETE /api/aides-parametres), éligibilité
 * (GET /api/membres/{id}/eligible-aide, calculée par le serveur), demande (POST /api/sorties/demande-aide)
 * et décisions. Le serveur peut refuser une demande (par ex. sans session active) : le motif est affiché tel quel.
 */
export default function AssistanceScreen({ breadcrumb }: { breadcrumb: string[] }) {
  const types = useQuery({ queryKey: ["aides-parametres"], queryFn: aidesApi.types });
  const [typeForm, setTypeForm] = useState<null | { t?: ParametresAide }>(null);
  const [demande, setDemande] = useState(false);
  const op = useOperation();

  return (
    <Page>
      <ScreenHeader variant="stack" breadcrumb={breadcrumb} eyebrow="SOLIDARITÉ & ASSISTANCE" title="Assistance"
        subtitle="Les aides versées aux membres lors d'un événement particulier."
        actions={op.canWrite ? <>
          <Button title="Ajouter un type d'aide" icon="plus" variant="secondary" onPress={() => setTypeForm({})} />
          <Button title="Demander une assistance" icon="life-buoy" onPress={() => setDemande(true)} />
        </> : <Badge label="Lecture seule" tone="info" />} />

      <Panel>
        <PanelHeading title="Types d'aide" subtitle="Référentiel des assistances et de leurs montants." />
        <AsyncContent isLoading={types.isLoading} error={types.error} onRetry={() => types.refetch()} isEmpty={!types.data?.length} emptyTitle="Aucun type d'aide défini">
          <DataTable<ParametresAide>
            rows={types.data ?? []} keyOf={(t) => t.id} onRowPress={op.canWrite ? (t) => setTypeForm({ t }) : undefined}
            columns={[
              { key: "t", title: "Type d'aide", flex: 2, render: (t) => t.typeAide },
              { key: "m", title: "Montant", flex: 1, align: "right", render: (t) => fcfa(t.montant) },
            ]}
          />
        </AsyncContent>
      </Panel>

      <SortiesPanel title="Demandes d'assistance" subtitle="Décisions sur les aides demandées." filter={(s) => s.raison.startsWith("aide_")} />

      {typeForm ? <TypeForm initial={typeForm.t} onClose={() => setTypeForm(null)}
        onDelete={typeForm.t ? () => { const t = typeForm.t!; setTypeForm(null);
          op.ask({ title: "Supprimer le type d'aide", destructive: true, message: "Impossible si ce type d'aide a déjà été utilisé.", details: [{ label: "Type", value: t.typeAide }],
            run: () => aidesApi.supprimer(t.id), success: "Type d'aide supprimé" }); } : undefined}
        onSubmit={(typeAide, montant) => { const t = typeForm.t; setTypeForm(null);
          op.ask({ title: t ? "Modifier le type d'aide" : "Créer le type d'aide", details: [{ label: "Type", value: typeAide }, { label: "Montant", value: fcfa(montant) }],
            run: () => (t ? aidesApi.modifier(t.id, typeAide, montant) : aidesApi.creer(typeAide, montant)), success: t ? "Type d'aide modifié" : "Type d'aide créé" }); }} /> : null}

      {demande ? <DemandeForm types={types.data ?? []} onClose={() => setDemande(false)} onSubmit={(mid, typeAide, nom) => {
        setDemande(false);
        op.ask({ title: "Enregistrer la demande d'assistance", details: [{ label: "Membre", value: nom }, { label: "Type", value: typeAide }],
          run: () => sortiesApi.demandeAide(mid, typeAide), success: "Demande d'assistance enregistrée", successMessage: "Elle apparaît dans « Demandes d'assistance »." });
      }} /> : null}
      {op.element}
    </Page>
  );
}

const TypeForm: React.FC<{ initial?: ParametresAide; onClose: () => void; onSubmit: (t: string, m: number) => void; onDelete?: () => void }> = ({ initial, onClose, onSubmit, onDelete }) => {
  const [t, setT] = useState(initial?.typeAide ?? "");
  const [raw, setRaw] = useState(initial ? String(initial.montant) : "");
  const [err, setErr] = useState<string | null>(null);
  return (
    <Modal visible title={initial ? "Modifier le type d'aide" : "Nouveau type d'aide"} onClose={onClose}>
      <TextField label="Type d'aide" value={t} onChangeText={setT} placeholder="Ex. naissance, décès, mariage" />
      <TextField label="Montant (FCFA)" value={raw} onChangeText={setRaw} keyboardType="numeric" error={err} />
      <View style={styles.actions}>
        {onDelete ? <Button title="Supprimer" icon="trash-2" variant="secondary" onPress={onDelete} style={{ flex: 1 }} /> : null}
        <Button title="Vérifier" iconRight="arrow-up-right" style={{ flex: 1 }} onPress={() => {
          const n = parseAmount(raw);
          if (!t.trim()) return setErr("Indiquez le type d'aide.");
          if (n === null) return setErr("Saisissez un montant positif.");
          onSubmit(t.trim(), n);
        }} />
      </View>
    </Modal>
  );
};

const DemandeForm: React.FC<{ types: ParametresAide[]; onClose: () => void; onSubmit: (mid: string, typeAide: string, nom: string) => void }> = ({ types, onClose, onSubmit }) => {
  const membres = useMembres();
  const [mid, setMid] = useState("");
  const [type, setType] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const elig = useQuery({ queryKey: ["eligible-aide", mid], queryFn: () => membresApi.eligibiliteAide(mid), enabled: !!mid, retry: 0 });
  return (
    <Modal visible title="Demande d'assistance" onClose={onClose}>
      <Text style={styles.muted}>L'éligibilité est vérifiée à l'enregistrement.</Text>
      <MemberPicker value={mid} onChange={setMid} />
      {mid ? (
        <InfoBox>
          {elig.isLoading ? <Text style={styles.muted}>Vérification…</Text> : elig.data ? (
            <>
              <Badge label={elig.data.eligible ? "Éligible" : "Non éligible"} tone={elig.data.eligible ? "good" : "warning"} />
              {elig.data.message ? <Text style={[styles.muted, { marginTop: 8 }]}>{elig.data.message}</Text> : null}
            </>
          ) : <Text style={styles.muted}>Éligibilité indisponible.</Text>}
        </InfoBox>
      ) : null}
      <Select label="Type d'aide" value={type} onChange={setType} options={types.map((t) => ({ value: t.typeAide, label: t.typeAide, sub: fcfa(t.montant) }))} />
      {err ? <Text style={[styles.muted, { color: COLORS.destructive, marginTop: 8 }]}>{err}</Text> : null}
      <Button title="Vérifier" iconRight="arrow-up-right" fullWidth style={{ marginTop: 22 }} disabled={elig.data?.eligible === false}
        onPress={() => { if (!mid || !type) return setErr("Choisissez un membre et un type d'aide."); onSubmit(mid, type, fullName(membres.data?.find((m) => m.id === mid))); }} />
    </Modal>
  );
};

const styles = StyleSheet.create({
  actions: { flexDirection: "row", gap: 10, marginTop: 22 },
  muted: { ...TYPOGRAPHY.small, color: COLORS.mutedForeground },
});
