import React, { useMemo, useState } from "react";
import { View, Text, FlatList, RefreshControl, StyleSheet, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, SPACING, BORDER_RADIUS, TYPOGRAPHY, TOUCH_MIN } from "../../constants/config";
import { useTransactions } from "../../hooks/useTransaction";
import { formatCurrency } from "../../utils/formatters";
import { ScreenHeader, SearchBar, Card, AsyncContent, EmptyState } from "../../components/ui";
import type { Transaction } from "../../types/transaction.types";

type Filter = "ALL" | "CREDIT" | "DEBIT";
const FILTERS: { key: Filter; label: string }[] = [
  { key: "ALL", label: "Tout" },
  { key: "CREDIT", label: "Versements" },
  { key: "DEBIT", label: "Sorties" },
];

/**
 * Historique des opérations (lecture seule, tous les responsables).
 * Service : transaction.service → routes au contrat /api/membres, /api/versements, /api/sorties.
 * Aucun calcul : filtrage et affichage uniquement.
 */
export default function AdminHistoryScreen() {
  const { data, isLoading, error, refetch, isRefetching } = useTransactions();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("ALL");

  const items = useMemo(() => {
    const list: Transaction[] = Array.isArray(data) ? data : [];
    const q = search.trim().toLowerCase();
    return list.filter(
      (t) =>
        (filter === "ALL" || t.transactionDirection === filter) &&
        (!q || [t.memberFullName, t.transactionType].filter(Boolean).join(" ").toLowerCase().includes(q))
    );
  }, [data, search, filter]);

  return (
    <View style={styles.container}>
      <ScreenHeader title="Historique" subtitle="Versements et sorties" icon="time" variant="stack" />
      <View style={styles.toolbar}>
        <SearchBar value={search} onChangeText={setSearch} placeholder="Rechercher un membre ou un type…" />
        <View style={styles.filters}>
          {FILTERS.map((f) => (
            <TouchableOpacity
              key={f.key}
              onPress={() => setFilter(f.key)}
              style={[styles.chip, filter === f.key && styles.chipActive]}
              accessibilityRole="button"
              accessibilityState={{ selected: filter === f.key }}
            >
              <Text style={[styles.chipText, filter === f.key && styles.chipTextActive]}>{f.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <AsyncContent
        isLoading={isLoading}
        error={error}
        onRetry={refetch}
        errorTitle="Échec du chargement de l’historique"
      >
        <FlatList
          data={items}
          keyExtractor={(t) => `${t.transactionDirection}-${t.id}`}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} />}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <EmptyState icon="receipt-outline" title="Aucune opération" message={search ? "Aucun résultat pour cette recherche." : undefined} />
          }
          renderItem={({ item: t }) => {
            const credit = t.transactionDirection === "CREDIT";
            const color = credit ? COLORS.success : COLORS.error;
            return (
              <Card accentColor={color}>
                <View style={styles.row}>
                  <View style={[styles.icon, { backgroundColor: `${color}1A` }]}>
                    <Ionicons name={credit ? "arrow-down" : "arrow-up"} size={18} color={color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.name} numberOfLines={1}>{t.memberFullName || "Membre"}</Text>
                    <Text style={styles.meta}>
                      {t.transactionType} · {t.createdAt ? new Date(t.createdAt).toLocaleDateString("fr-FR") : "—"}
                    </Text>
                  </View>
                  <Text style={[styles.amount, { color }]}>
                    {credit ? "+" : "−"} {formatCurrency(t.amount)}
                  </Text>
                </View>
              </Card>
            );
          }}
        />
      </AsyncContent>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.surface },
  toolbar: { paddingHorizontal: SPACING.md, paddingTop: SPACING.md },
  filters: { flexDirection: "row", gap: SPACING.sm, marginTop: SPACING.sm },
  chip: {
    minHeight: TOUCH_MIN - 8,
    paddingHorizontal: SPACING.md,
    justifyContent: "center",
    borderRadius: BORDER_RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { ...TYPOGRAPHY.caption, color: COLORS.textSecondary },
  chipTextActive: { color: COLORS.textInverse, fontWeight: "600" },
  list: { padding: SPACING.md, paddingBottom: 120 },
  row: { flexDirection: "row", alignItems: "center", gap: SPACING.sm },
  icon: { width: 36, height: 36, borderRadius: BORDER_RADIUS.sm, alignItems: "center", justifyContent: "center" },
  name: { ...TYPOGRAPHY.bodyStrong, color: COLORS.text },
  meta: { ...TYPOGRAPHY.caption, color: COLORS.textSecondary },
  amount: { ...TYPOGRAPHY.bodyStrong },
});
