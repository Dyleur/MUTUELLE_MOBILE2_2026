/**
 * Registre des fonctions du périmètre et de leur statut contractuel.
 *
 * Le statut est DÉDUIT de `WEB_ENDPOINTS` (constants/api.ts), qui recense les
 * routes réellement exposées par le backend canonique. Ce fichier ne fait que
 * lire ce contrat : il n'ajoute aucune route et ne déclenche aucun appel.
 *
 * Quand une route est publiée et ajoutée à WEB_ENDPOINTS, la fonction passe
 * automatiquement de « en_attente_contrat » à « publiee » (règle : répercussion
 * le jour même dans le frontend).
 */
import { Ionicons } from "@expo/vector-icons";
import { WEB_ENDPOINTS } from "../constants/api";
import { ACCENTS, COLORS } from "../constants/config";

export type Espace = "admin" | "dashboard" | "membre";
export type ContractStatus = "publiee" | "en_attente_contrat" | "hors_contrat";

export interface FeatureEntry {
  key: string;
  label: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  /** Nom de l'écran dans le navigateur. */
  route: string;
  /** Espaces où l'entrée apparaît. */
  espaces: Espace[];
  /** Clés de WEB_ENDPOINTS requises (vide = aucune route requise). */
  contractRoutes: string[];
  /** true : l'écran comporte des actions d'écriture (Secrétaire Générale). */
  write: boolean;
  /** true : la fonction s'appuie sur un service externe hors contrat (ex. assistant). */
  external?: boolean;
}

const has = (key: string) => Object.prototype.hasOwnProperty.call(WEB_ENDPOINTS, key);

export const FEATURES: FeatureEntry[] = [
  // ── Modules de gestion (déjà au contrat) ──
  { key: "inscriptions", label: "Inscriptions", description: "Adhésions et frais d'inscription", icon: "person-add", color: ACCENTS.indigo, route: "InscriptionsScreen", espaces: ["admin", "dashboard"], contractRoutes: ["membres", "versementInscription"], write: true },
  { key: "solidarite", label: "Solidarité", description: "Cotisations au fonds social", icon: "heart", color: ACCENTS.rose, route: "SolidarityScreen", espaces: ["admin", "dashboard"], contractRoutes: ["versementSolidarite"], write: true },
  { key: "epargne", label: "Épargne", description: "Dépôts et retraits", icon: "wallet", color: ACCENTS.magenta, route: "SavingsScreen", espaces: ["admin", "dashboard"], contractRoutes: ["versementEpargne", "demandeRetrait"], write: true },
  { key: "emprunts", label: "Emprunts", description: "Demandes et suivi des prêts", icon: "cash", color: ACCENTS.violet, route: "LoansScreen", espaces: ["admin", "dashboard"], contractRoutes: ["prets", "demandePret"], write: true },
  { key: "assistances", label: "Assistances", description: "Aides accordées aux membres", icon: "medkit", color: ACCENTS.deepIndigo, route: "AssistanceScreen", espaces: ["admin", "dashboard"], contractRoutes: ["aidesParametres", "demandeAide"], write: true },
  { key: "remboursements", label: "Remboursements", description: "Échéances et pénalités", icon: "repeat", color: ACCENTS.cyan, route: "RepaymentsScreen", espaces: ["admin", "dashboard"], contractRoutes: ["remboursements"], write: true },
  { key: "membres", label: "Membres", description: "Annuaire et fiches membres", icon: "people", color: COLORS.primary, route: "MembersManagement", espaces: ["admin", "dashboard"], contractRoutes: ["membres"], write: true },
  { key: "comptes", label: "Comptes membres", description: "Soldes par membre", icon: "card", color: ACCENTS.sky, route: "MemberAccounts", espaces: ["admin", "dashboard"], contractRoutes: ["membres", "versements", "sorties"], write: false },

  // ── Fonctions transverses à accueillir ──
  { key: "sessions", label: "Sessions", description: "Calendrier et statut des sessions", icon: "calendar", color: ACCENTS.ocean, route: "Sessions", espaces: ["admin", "dashboard", "membre"], contractRoutes: ["sessions"], write: true },
  { key: "renflouement", label: "Renflouement", description: "Appels et paiements de renflouement", icon: "refresh-circle", color: COLORS.warning, route: "Renflouement", espaces: ["admin", "dashboard"], contractRoutes: ["renflouements"], write: true },
  { key: "bilans", label: "Bilans", description: "Bilans de session et d'exercice", icon: "bar-chart", color: COLORS.success, route: "Bilans", espaces: ["admin", "dashboard"], contractRoutes: ["bilans"], write: false },
  { key: "historique", label: "Historique", description: "Versements et sorties", icon: "time", color: COLORS.greyDark, route: "HistoriqueAdmin", espaces: ["admin", "dashboard"], contractRoutes: ["versements", "sorties"], write: false },

  // ── Assistant conversationnel (L14) ──
  { key: "assistant", label: "Assistant", description: "Questions sur la mutuelle", icon: "chatbubbles", color: COLORS.primary, route: "Chatbot", espaces: ["admin", "dashboard", "membre"], contractRoutes: [], write: false, external: true },
];

export function getContractStatus(f: FeatureEntry): ContractStatus {
  if (f.external) return "hors_contrat";
  return f.contractRoutes.every(has) ? "publiee" : "en_attente_contrat";
}

/** Routes manquantes au contrat pour une fonction. */
export function getMissingRoutes(f: FeatureEntry): string[] {
  return f.contractRoutes.filter((k) => !has(k));
}

export function getFeature(key: string): FeatureEntry {
  const f = FEATURES.find((x) => x.key === key);
  if (!f) throw new Error(`Fonction inconnue dans le registre : ${key}`);
  return f;
}

/** Entrées visibles dans un espace donné. */
export function featuresFor(espace: Espace): FeatureEntry[] {
  return FEATURES.filter((f) => f.espaces.includes(espace));
}
