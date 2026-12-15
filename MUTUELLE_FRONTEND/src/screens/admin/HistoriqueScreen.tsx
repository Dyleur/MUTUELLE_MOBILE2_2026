import React, { useState } from "react";
import { View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { AsyncContent, Panel, PanelHeading, ScreenHeader, Segmented } from "../../components/ui";
import { Page } from "../../components/layout/Page";
import { operationsApi } from "../../services/api";
import { OperationsTable } from "../shared/OperationsTable";

/** Journal des opérations (L16) : GET /api/operations?sens=… — source unique de l'historique. */
export default function HistoriqueScreen({ breadcrumb }: { breadcrumb: string[] }) {
  const [sens, setSens] = useState("");
  const q = useQuery({ queryKey: ["operations", "journal", sens], queryFn: () => operationsApi.journal(sens ? { sens } : {}) });
  const rows = (q.data ?? []).slice().sort((a, b) => (b.dateOperation ?? "").localeCompare(a.dateOperation ?? ""));
  return (
    <Page>
      <ScreenHeader variant="stack" breadcrumb={breadcrumb} eyebrow="TRAÇABILITÉ" title="Historique" subtitle="Toutes les opérations validées, inscrites au journal." />
      <Panel>
        <PanelHeading title="Journal des opérations" subtitle={`${rows.length} écriture(s)`}
          right={<Segmented value={sens} onChange={setSens} options={[{ value: "", label: "Toutes" }, { value: "ENTREE", label: "Entrées" }, { value: "SORTIE", label: "Sorties" }]} />} />
        <AsyncContent isLoading={q.isLoading} error={q.error} onRetry={() => q.refetch()} isEmpty={rows.length === 0}
          emptyTitle="Le journal est vide" emptyMessage="Les opérations apparaissent ici une fois validées.">
          <View><OperationsTable rows={rows} /></View>
        </AsyncContent>
      </Panel>
    </Page>
  );
}
