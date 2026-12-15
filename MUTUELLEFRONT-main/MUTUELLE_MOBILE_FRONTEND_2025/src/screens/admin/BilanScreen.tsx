/**
 * Écran Bilan — lot L12 (BF-14).
 *
 * Trois portées de restitution (global, exercice, session) et l'export
 * imprimable produit par le serveur. Tous les montants affichés viennent de
 * GET /api/bilan/* : l'écran n'additionne et n'estime rien.
 */
import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import {
  BORDER_RADIUS,
  COLORS,
  FONT_SIZES,
  FONT_WEIGHTS,
  SPACING,
} from "../../constants/config";
import { EmptyState, ScreenHeader } from "../../components/ui";
import RoleAccessBanner from "../../components/ui/RoleAccessBanner";
import { useAuthContext } from "../../context/AuthContext";
import { useBilan } from "../../hooks/useBilan";
import { useExercices } from "../../hooks/useExercise";
import { exportBilan } from "../../utils/pdfGenerator";
import { formatCurrency } from "../../utils/formatters";
import { LIBELLE_TYPE_OPERATION } from "../../types/operation.types";
import type { PorteeBilan } from "../../types/bilan.types";

const PORTEES: { cle: PorteeBilan; libelle: string; icone: string }[] = [
  { cle: "global", libelle: "Global", icone: "globe-outline" },
  { cle: "exercice", libelle: "Exercice", icone: "calendar-outline" },
  { cle: "session", libelle: "Session", icone: "time-outline" },
];

const formatDate = (valeur?: string | null): string => {
  if (!valeur) return "—";
  const date = new Date(valeur);
  return Number.isNaN(date.getTime())
    ? String(valeur)
    : date.toLocaleDateString("fr-FR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
};

/** Ligne libellé / montant d'un bloc du bilan. */
const Ligne = ({
  libelle,
  montant,
  fort = false,
  couleur,
}: {
  libelle: string;
  montant: number;
  fort?: boolean;
  couleur?: string;
}) => (
  <View style={styles.ligne}>
    <Text style={[styles.ligneLibelle, fort && styles.ligneForte]} numberOfLines={2}>
      {libelle}
    </Text>
    <Text
      style={[
        styles.ligneMontant,
        fort && styles.ligneForte,
        !!couleur && { color: couleur },
      ]}
    >
      {formatCurrency(montant)}
    </Text>
  </View>
);

/** Bloc titré du bilan. */
const Bloc = ({
  titre,
  icone,
  children,
}: {
  titre: string;
  icone: string;
  children: React.ReactNode;
}) => (
  <View style={styles.bloc}>
    <View style={styles.blocEntete}>
      <Ionicons name={icone as any} size={18} color={COLORS.primary} />
      <Text style={styles.blocTitre}>{titre}</Text>
    </View>
    {children}
  </View>
);

export default function BilanScreen() {
  const { user } = useAuthContext();
  const [portee, setPortee] = useState<PorteeBilan>("global");
  const [exerciceId, setExerciceId] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string>("");
  const [exportEnCours, setExportEnCours] = useState(false);

  const { data: exercices } = useExercices();

  const identifiant = useMemo(() => {
    if (portee === "exercice") return exerciceId;
    if (portee === "session") return sessionId.trim() || null;
    return null;
  }, [portee, exerciceId, sessionId]);

  const {
    data: bilan,
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  } = useBilan(portee, identifiant);

  const changerPortee = (cible: PorteeBilan) => {
    setPortee(cible);
    if (cible === "exercice" && !exerciceId && exercices?.length) {
      setExerciceId(String(exercices[0].id));
    }
  };

  const lancerExport = async () => {
    setExportEnCours(true);
    try {
      await exportBilan(portee, identifiant ?? undefined);
    } finally {
      setExportEnCours(false);
    }
  };

  const attenteSelection =
    (portee === "exercice" && !exerciceId) || (portee === "session" && !identifiant);

  return (
    <SafeAreaView style={styles.conteneur} edges={["top"]}>
      <ScreenHeader
        title="Bilans"
        subtitle="Restitution des opérations validées"
        icon="bar-chart-outline"
        showBackButton={false}
      />

      <ScrollView
        contentContainerStyle={styles.contenu}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={() => refetch()} />
        }
      >
        <RoleAccessBanner user={user} compact />

        {/* Choix de la portée */}
        <View style={styles.selecteurPortee}>
          {PORTEES.map((item) => {
            const actif = portee === item.cle;
            return (
              <TouchableOpacity
                key={item.cle}
                style={[styles.puce, actif && styles.puceActive]}
                onPress={() => changerPortee(item.cle)}
                accessibilityRole="button"
                accessibilityLabel={`Bilan ${item.libelle}`}
              >
                <Ionicons
                  name={item.icone as any}
                  size={16}
                  color={actif ? COLORS.textInverse : COLORS.textSecondary}
                />
                <Text style={[styles.puceTexte, actif && styles.puceTexteActif]}>
                  {item.libelle}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Sélection de l'exercice */}
        {portee === "exercice" && (
          <View style={styles.bloc}>
            <Text style={styles.blocTitre}>Exercice</Text>
            {exercices?.length ? (
              <View style={styles.listePuces}>
                {exercices.map((exercice: any) => {
                  const actif = String(exercice.id) === exerciceId;
                  return (
                    <TouchableOpacity
                      key={String(exercice.id)}
                      style={[styles.puceSecondaire, actif && styles.puceActive]}
                      onPress={() => setExerciceId(String(exercice.id))}
                    >
                      <Text
                        style={[styles.puceTexte, actif && styles.puceTexteActif]}
                      >
                        {exercice.name ?? exercice.nom ?? String(exercice.id)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : (
              <Text style={styles.note}>
                Aucun exercice n'est enregistré dans la base.
              </Text>
            )}
          </View>
        )}

        {/* Saisie de la session */}
        {portee === "session" && (
          <View style={styles.bloc}>
            <Text style={styles.blocTitre}>Session</Text>
            <TextInput
              style={styles.champ}
              value={sessionId}
              onChangeText={setSessionId}
              placeholder="Identifiant de la session"
              placeholderTextColor={COLORS.textLight}
              autoCapitalize="none"
            />
            <Text style={styles.note}>
              La gestion des sessions est portée par un autre lot : le bilan de
              session s'appuie sur les écritures déjà rattachées à la session.
            </Text>
          </View>
        )}

        {attenteSelection ? (
          <EmptyState
            title="Sélection requise"
            message={
              portee === "exercice"
                ? "Choisissez l'exercice à restituer."
                : "Renseignez l'identifiant de la session à restituer."
            }
            icon="options-outline"
          />
        ) : isLoading ? (
          <EmptyState type="loading" title="Lecture du bilan…" />
        ) : isError ? (
          <EmptyState
            type="error"
            title="Bilan indisponible"
            message={
              (error as any)?.response?.data?.message ??
              (error as any)?.message ??
              "Le serveur n'a pas pu produire ce bilan."
            }
            onRetry={() => refetch()}
          />
        ) : !bilan ? (
          <EmptyState title="Aucun bilan renvoyé" icon="document-outline" />
        ) : (
          <>
            {/* Synthèse */}
            <Bloc titre={bilan.porteeLibelle || "Synthèse"} icone="stats-chart-outline">
              <Text style={styles.periode}>
                Période : {formatDate(bilan.periode?.debut)} →{" "}
                {formatDate(bilan.periode?.fin)}
              </Text>
              <Ligne
                libelle="Total des entrées"
                montant={bilan.totalEntrees}
                couleur={COLORS.success}
              />
              <Ligne
                libelle="Total des sorties"
                montant={bilan.totalSorties}
                couleur={COLORS.error}
              />
              <Ligne libelle="Résultat" montant={bilan.resultat} fort />
            </Bloc>

            {/* Ventilation par nature */}
            <Bloc titre="Ventilation par nature" icone="list-outline">
              {bilan.natures.length === 0 ? (
                <Text style={styles.note}>
                  Aucune opération validée sur cette portée.
                </Text>
              ) : (
                bilan.natures.map((ligne) => (
                  <Ligne
                    key={`${ligne.type}-${ligne.sens}`}
                    libelle={`${LIBELLE_TYPE_OPERATION[ligne.type] ?? ligne.type} (${
                      ligne.nombre
                    }) — ${ligne.sens === "ENTREE" ? "entrée" : "sortie"}`}
                    montant={ligne.montant}
                    couleur={
                      ligne.sens === "ENTREE" ? COLORS.success : COLORS.error
                    }
                  />
                ))
              )}
            </Bloc>

            {/* Caisses */}
            {bilan.caisses && (
              <Bloc titre="Soldes de caisse" icone="wallet-outline">
                <Ligne libelle="Caisse Inscription" montant={bilan.caisses.inscription} />
                <Ligne libelle="Caisse Solidarité" montant={bilan.caisses.solidarite} />
                <Ligne libelle="Caisse Épargne" montant={bilan.caisses.epargne} />
                <Ligne libelle="Total" montant={bilan.caisses.total} fort />
              </Bloc>
            )}

            {/* Trésor */}
            {bilan.tresor && (
              <Bloc titre="Trésor des membres" icone="server-outline">
                <Ligne libelle="Épargnes cumulées" montant={bilan.tresor.totalEpargnes} />
                <Ligne libelle="Intérêts cumulés" montant={bilan.tresor.totalInterets} />
              </Bloc>
            )}

            {/* Dettes */}
            {bilan.dettes && (
              <Bloc titre="Dettes des membres" icone="alert-circle-outline">
                <Ligne libelle="Inscription" montant={bilan.dettes.detteInscription} />
                <Ligne libelle="Solidarité" montant={bilan.dettes.detteSolidarite} />
                <Ligne libelle="Emprunts" montant={bilan.dettes.detteEmprunt} />
                <Ligne libelle="Total" montant={bilan.dettes.total} fort />
              </Bloc>
            )}

            {/* Prêts en cours */}
            {bilan.pretsEnCours && (
              <Bloc titre="Emprunts en cours" icone="cash-outline">
                <View style={styles.ligne}>
                  <Text style={styles.ligneLibelle}>Nombre</Text>
                  <Text style={styles.ligneMontant}>{bilan.pretsEnCours.nombre}</Text>
                </View>
                <Ligne libelle="Capital décaissé" montant={bilan.pretsEnCours.montantTotal} />
                <Ligne libelle="Reste dû" montant={bilan.pretsEnCours.resteDu} fort />
              </Bloc>
            )}

            {/* Session */}
            {bilan.session && (
              <Bloc titre="Mouvements de la session" icone="people-outline">
                <Ligne libelle="Agapè prélevé" montant={bilan.session.agapePreleve} />
                <Ligne libelle="Assistances versées" montant={bilan.session.aidesVersees} />
                <Ligne
                  libelle="Intérêts accumulés"
                  montant={bilan.session.interetsAccumules}
                />
                <Ligne
                  libelle="Intérêts redistribués"
                  montant={bilan.session.interetsRedistribues}
                />
              </Bloc>
            )}

            {/* Effectifs */}
            {bilan.effectifs && (
              <Bloc titre="Effectifs" icone="person-outline">
                <View style={styles.ligne}>
                  <Text style={styles.ligneLibelle}>Membres enregistrés</Text>
                  <Text style={styles.ligneMontant}>{bilan.effectifs.total}</Text>
                </View>
                <View style={styles.ligne}>
                  <Text style={styles.ligneLibelle}>Actifs</Text>
                  <Text style={styles.ligneMontant}>{bilan.effectifs.actifs}</Text>
                </View>
                <View style={styles.ligne}>
                  <Text style={styles.ligneLibelle}>Inactifs</Text>
                  <Text style={styles.ligneMontant}>{bilan.effectifs.inactifs}</Text>
                </View>
              </Bloc>
            )}

            <TouchableOpacity
              style={[styles.boutonExport, exportEnCours && styles.boutonDesactive]}
              onPress={lancerExport}
              disabled={exportEnCours}
              accessibilityRole="button"
              accessibilityLabel="Exporter le bilan"
            >
              {exportEnCours ? (
                <ActivityIndicator size="small" color={COLORS.textInverse} />
              ) : (
                <Ionicons name="print-outline" size={18} color={COLORS.textInverse} />
              )}
              <Text style={styles.boutonExportTexte}>
                {exportEnCours ? "Préparation du document…" : "Exporter le bilan"}
              </Text>
            </TouchableOpacity>

            <Text style={styles.piedDePage}>
              Document produit par le serveur. Bilan calculé le{" "}
              {formatDate(bilan.calculeLe)}.
            </Text>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  conteneur: { flex: 1, backgroundColor: COLORS.surface },
  contenu: { padding: SPACING.md, paddingBottom: SPACING.xl * 2, gap: SPACING.md },

  selecteurPortee: { flexDirection: "row", gap: SPACING.sm },
  listePuces: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm },
  puce: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.xs,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  puceSecondaire: {
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.surfaceSecondary,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  puceActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  puceTexte: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    fontWeight: FONT_WEIGHTS.medium,
  },
  puceTexteActif: { color: COLORS.textInverse },

  bloc: {
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    gap: SPACING.xs,
  },
  blocEntete: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.xs,
    marginBottom: SPACING.xs,
  },
  blocTitre: {
    fontSize: FONT_SIZES.md,
    fontWeight: FONT_WEIGHTS.semibold,
    color: COLORS.textDark,
  },
  periode: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  note: { fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, lineHeight: 18 },

  ligne: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: SPACING.xs,
    gap: SPACING.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.borderLight,
  },
  ligneLibelle: { flex: 1, fontSize: FONT_SIZES.sm, color: COLORS.textSecondary },
  ligneMontant: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textDark,
    fontWeight: FONT_WEIGHTS.medium,
  },
  ligneForte: { color: COLORS.textDark, fontWeight: FONT_WEIGHTS.bold },

  champ: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.sm,
    fontSize: FONT_SIZES.sm,
    color: COLORS.textDark,
    backgroundColor: COLORS.surface,
  },

  boutonExport: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.sm,
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
  },
  boutonDesactive: { opacity: 0.6 },
  boutonExportTexte: {
    color: COLORS.textInverse,
    fontSize: FONT_SIZES.md,
    fontWeight: FONT_WEIGHTS.semibold,
  },
  piedDePage: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textLight,
    textAlign: "center",
  },
});
