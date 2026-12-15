import React from "react";
import { useQuery } from "@tanstack/react-query";
import { AsyncContent, Panel, PanelHeading, ScreenHeader } from "../../components/ui";
import { Page } from "../../components/layout/Page";
import { operationsApi } from "../../services/api";
import { useSession } from "../../session/SessionContext";
import { OperationsTable } from "../shared/OperationsTable";

/** Historique du membre : GET /api/operations/membre/{id} (un historique vide reste vide). */
export default function MemberHistoryScreen() {
  const { user } = useSession();
  const id = user?.membreId ?? "";
  const q = useQuery({ queryKey: ["operations", "membre", id], queryFn: () => operationsApi.duMembre(id), enabled: !!id });
  const rows = (q.data ?? []).slice().sort((a, b) => (b.dateOperation ?? "").localeCompare(a.dateOperation ?? ""));
  return (
    <Page>
      <ScreenHeader breadcrumb={["Espace membre", "Historique"]} eyebrow="MES OPÉRATIONS" title="Mon historique" subtitle="Toutes vos opérations validées par la mutuelle." />
      <Panel>
        <PanelHeading title="Opérations" subtitle={`${rows.length} écriture(s)`} />
        <AsyncContent isLoading={q.isLoading} error={q.error} onRetry={() => q.refetch()} isEmpty={rows.length === 0}
          emptyTitle="Aucune opération pour le moment" emptyMessage="Vos dépôts, cotisations et remboursements validés apparaîtront ici.">
          <OperationsTable rows={rows} showMember={false} allowDetail={false} />
        </AsyncContent>
      </Panel>
    </Page>
  );
}
