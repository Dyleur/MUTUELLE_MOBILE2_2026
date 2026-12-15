import React, { useState } from "react";
import { Text } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { AmountText, Badge, DataTable, KeyValue, MemberCell, Modal } from "../../components/ui";
import { COLORS, TYPOGRAPHY } from "../../theme/tokens";
import { operationsApi } from "../../services/api";
import type { OperationResponse } from "../../types";
import { amount, dateTime, fcfa, humanize } from "../../utils/format";

/** Tableau d'écritures du journal ; un appui ouvre le détail (et, pour les postes, les écritures filles). */
export const OperationsTable: React.FC<{ rows: OperationResponse[]; showMember?: boolean; allowDetail?: boolean }> = ({ rows, showMember = true, allowDetail = true }) => {
  const [sel, setSel] = useState<OperationResponse | null>(null);
  return (
    <>
      <DataTable<OperationResponse>
        rows={rows} keyOf={(o) => o.id} onRowPress={allowDetail ? setSel : undefined}
        columns={[
          showMember
            ? { key: "m", title: "Membre", flex: 2, render: (o) => <MemberCell first={o.membreNom ?? "Mutuelle"} sub={dateTime(o.dateOperation)} id={o.membreId ?? o.id} /> }
            : { key: "d", title: "Date", flex: 1.3, render: (o) => dateTime(o.dateOperation) },
          { key: "t", title: "Opération", flex: 1.6, render: (o) => <Text style={[TYPOGRAPHY.small, { color: COLORS.foreground }]}>{o.libelle || humanize(o.type)}</Text> },
          { key: "c", title: "Caisse", flex: 1, render: (o) => <Badge label={humanize(o.caisse)} tone="neutral" /> },
          { key: "a", title: "Montant", flex: 1.2, align: "right", render: (o) => <AmountText text={amount(o.montant)} direction={o.sens === "ENTREE" ? "in" : o.sens === "SORTIE" ? "out" : "none"} /> },
        ]}
      />
      {sel ? <OperationDetail op={sel} onClose={() => setSel(null)} /> : null}
    </>
  );
};

const OperationDetail: React.FC<{ op: OperationResponse; onClose: () => void }> = ({ op, onClose }) => {
  const filles = useQuery({ queryKey: ["operation", op.id, "filles"], queryFn: () => operationsApi.ecrituresFilles(op.id), retry: 0 });
  return (
    <Modal visible title={op.libelle || humanize(op.type)} onClose={onClose}>
      <KeyValue label="Montant" value={fcfa(op.montant)} strong />
      <KeyValue label="Sens" value={op.sens === "ENTREE" ? "Entrée" : "Sortie"} />
      <KeyValue label="Caisse" value={humanize(op.caisse)} />
      <KeyValue label="Type" value={humanize(op.type)} />
      <KeyValue label="Date" value={dateTime(op.dateOperation)} />
      {op.membreNom ? <KeyValue label="Membre" value={op.membreNom} /> : null}
      {op.referenceType ? <KeyValue label="Référence" value={humanize(op.referenceType)} /> : null}
      {(filles.data ?? []).length > 0 ? (
        <>
          <Text style={[TYPOGRAPHY.eyebrow, { color: COLORS.primary, marginTop: 16 }]}>Écritures liées</Text>
          {(filles.data ?? []).map((f) => <KeyValue key={f.id} label={f.libelle || humanize(f.type)} value={fcfa(f.montant)} />)}
        </>
      ) : null}
    </Modal>
  );
};
