/** Mise en forme d'affichage uniquement (aucun calcul financier). */
const nf = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });

export const toNumber = (v: unknown): number | null => {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
};

/** 12 450 000 (sans devise ; la devise est affichée à part, comme dans le design). */
export const amount = (v: unknown): string => {
  const n = toNumber(v);
  return n === null ? "—" : nf.format(n).replace(/ | /g, " ");
};

export const fcfa = (v: unknown): string => (toNumber(v) === null ? "—" : `${amount(v)} FCFA`);

export const percent = (v: unknown): string => {
  const n = toNumber(v);
  return n === null ? "—" : `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(n * 100)} %`;
};

const MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

export const date = (iso?: string | null): string => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

export const dateTime = (iso?: string | null): string => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return `${date(iso)} · ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

export const longToday = (): string => {
  const s = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date());
  return s.charAt(0).toUpperCase() + s.slice(1);
};

export const initials = (first?: string | null, last?: string | null): string =>
  `${(first ?? "").trim().charAt(0)}${(last ?? "").trim().charAt(0)}`.toUpperCase() || "—";

export const fullName = (m?: { prenom?: string | null; nom?: string | null } | null): string =>
  [m?.prenom, m?.nom].filter(Boolean).join(" ") || "—";

/** Libellés lisibles des statuts renvoyés par le serveur (affichage, sans interprétation métier). */
export const STATUT_SORTIE_LABELS: Record<string, string> = {
  en_attente_secretaire_general: "En attente — 1re validation",
  en_attente_tresorier: "En attente — 2e validation",
  accepte_par_sg_accepte_par_tr: "Validée",
  accepte_par_sg_refuse_par_tr: "Refusée (2e validation)",
  refuse_par_sg_accepte_par_tr: "Refusée (1re validation)",
  refuse_par_sg_refuse_par_tr: "Refusée",
};

export const STATUT_VERSEMENT_LABELS: Record<string, string> = { en_attente: "En attente", accepte: "Validé" };

export const RAISON_LABELS: Record<string, string> = {
  inscription: "Inscription",
  epargne: "Dépôt d'épargne",
  solidarite: "Solidarité",
  pret: "Emprunt",
  retrait: "Retrait d'épargne",
};

export const humanize = (code?: string | null): string =>
  !code ? "—" : RAISON_LABELS[code] ?? code.replace(/_/g, " ").toLowerCase().replace(/^./, (c) => c.toUpperCase());

/** Libellés des valeurs d'état renvoyées par le serveur (« a jour », « non a jour », « Inactif »). */
export const etatLabel = (etat?: string | null): string => {
  if (!etat) return "—";
  const e = etat.toLowerCase();
  if (e === "a jour") return "À jour";
  if (e === "non a jour") return "Non à jour";
  return etat.charAt(0).toUpperCase() + etat.slice(1);
};

export const STATUT_REMBOURSEMENT_LABELS: Record<string, string> = {
  en_attente_tr: "En attente", valide_tr: "Validé", refuse_tr: "Refusé",
};

export const raisonSortieLabel = (raison?: string | null): string => {
  if (!raison) return "—";
  if (raison === "pret") return "Emprunt";
  if (raison === "retrait") return "Retrait d'épargne";
  if (raison.startsWith("aide_")) return `Aide — ${raison.slice(5)}`;
  return humanize(raison);
};
