import api from "../api/axiosInstance";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { WEB_ENDPOINTS } from "../constants/api";
import { ASYNC_STORAGE_KEYS } from "../constants/config";
import { Loan, Repayment } from "../types/loan.types";
import { buildMembreMap, toNumber, toText, unwrap } from "../adapters/webBackendData";

/**
 * Prêts et remboursements réels : /api/prets et /api/prets/{id}/remboursements.
 * La demande de prêt passe par /api/sorties/demande-pret (workflow SG/TR).
 */

const fetchMembresMap = async (): Promise<Map<string, any>> => {
  try {
    const response = await api.get(WEB_ENDPOINTS.membres);
    return buildMembreMap(Array.isArray(unwrap(response)) ? unwrap(response) : []);
  } catch {
    return new Map();
  }
};

const membreNom = (m: any): string =>
  m ? [toText(m.prenom), toText(m.nom)].filter(Boolean).join(" ") : "Membre inconnu";

export const fetchLoans = async (params?: Record<string, any>): Promise<Loan[]> => {
  const rawUser = await AsyncStorage.getItem(ASYNC_STORAGE_KEYS.currentUser);
  const storedUser: any = rawUser ? JSON.parse(rawUser) : null;
  const ownMemberId = storedUser?.is_membre ? String(storedUser?.id ?? "") : "";
  const loansEndpoint = ownMemberId
    ? `/api/membres/${encodeURIComponent(ownMemberId)}/prets`
    : WEB_ENDPOINTS.prets;
  const [response, membres] = await Promise.all([
    api.get(loansEndpoint),
    fetchMembresMap(),
  ]);
  const data = unwrap(response);
  const prets = Array.isArray(data) ? data : [];
  const membreId =
    params?.membre ?? params?.memberId ?? params?.membreId ?? params?.accountMemberId;

  return prets
    .filter((p: any) => !membreId || String(p?.membre?.id ?? p?.membreId) === String(membreId))
    .map((p: any): Loan => {
      const membre = membres.get(String(p?.membre?.id ?? p?.membreId));
      const montant = toNumber(p?.montant);
      const aRembourser = toNumber(p?.montantARembourser, montant);
      // L'API réelle n'expose ni `detteRestante` ni `montantRembourse` par prêt.
      // Le montant déjà réglé est calculé depuis les remboursements validés du
      // prêt dans l'écran ; ici on ne l'invente pas.
      const rembourse = 0;
      const statut = String(p?.statut ?? "").toLowerCase().includes("rembourse") &&
        !String(p?.statut ?? "").includes("non")
        ? "REMBOURSE"
        : "EN_COURS";
      return {
        id: toText(p?.id),
        amount: montant,
        remainingAmount: toNumber(p?.soldeRestant, statut === "REMBOURSE" ? 0 : aRembourser),
        interestAmount: aRembourser - montant,
        status: statut,
        date: toText(p?.datePret),
        membre: String(p?.membre?.id ?? p?.membreId ?? ""),
        membre_numero: String(p?.membre?.id ?? p?.membreId ?? ""),
        membre_nom: membreNom(membre ?? p?.membre),
        membre_info: membre
          ? {
              id: toText(membre.id),
              firstname: toText(membre.prenom),
              lastname: toText(membre.nom),
              email: toText(membre.couriel),
              isActive: true,
              phone: toText(membre.telephone),
            }
          : undefined,
        montant_emprunte: montant,
        montant_total_a_rembourser: aRembourser,
        montant_interet_retenu: toNumber(p?.montantInteretRetenu),
        montant_verse: toNumber(p?.montantVerse),
        montant_restant_a_rembourser: toNumber(p?.soldeRestant, aRembourser),
        montant_rembourse: rembourse,
        date_emprunt: toText(p?.datePret),
        statut,
        statut_display: statut === "REMBOURSE" ? "Remboursé" : "En cours",
        session_nom: "",
        notes: toText(p?.raison),
        remboursements_details: [],
        penalites: Array.isArray(p?.penalites) ? p.penalites : [],
      };
    });
};

export const fetchLoanById = async (id: string): Promise<Loan> => {
  const loans = await fetchLoans();
  const loan = loans.find((l) => String(l.id) === String(id));
  if (!loan) throw new Error("Prêt introuvable");
  const remboursements = await fetchRepayments({ pretId: id });
  return { ...loan, remboursements_details: remboursements };
};

/** POST /api/sorties/demande-pret { membreId, montant }. */
export const createLoan = async (payload: any): Promise<Loan> => {
  const membreId = String(payload.membre ?? payload.membreId ?? payload.memberId ?? "");
  const montant = Number(payload.montant ?? payload.montant_emprunte ?? payload.amount);
  const response = await api.post(WEB_ENDPOINTS.demandePret, { membreId, montant });
  const data = unwrap(response) ?? {};
  return {
    id: toText(data?.id),
    amount: montant,
    remainingAmount: montant,
    status: "EN_COURS",
    date: toText(data?.dateSortie ?? new Date().toISOString()),
    membre: membreId,
    membre_numero: membreId,
    montant_emprunte: montant,
    notes: toText(data?.raison),
  };
};

export const fetchRepayments = async (params?: Record<string, any>): Promise<Repayment[]> => {
  const prets = await fetchLoans();

  const cibles = params?.pretId
    ? prets.filter((p: any) => String(p?.id) === String(params.pretId))
    : prets;

  const results = await Promise.all(
    cibles.map(async (pret: any) => {
      const response = await api.get(`/api/prets/${encodeURIComponent(String(pret.id))}/remboursements`);
      const data = unwrap(response);
      return (Array.isArray(data) ? data : []).map((r: any): Repayment => {
        const montant = toNumber(r?.montant);
        return {
          id: toText(r?.id),
          emprunt: toText(pret?.id),
          emprunt_info: {
            id: toText(pret?.id),
            membre_id: String(pret?.membre?.id ?? pret?.membre ?? pret?.membreId ?? ""),
            membre_nom: membreNom(pret?.membre),
            montant_emprunte: toNumber(pret?.montant),
            montant_total_a_rembourser: toNumber(pret?.montantARembourser),
          },
          montant,
          montant_capital: montant,
          montant_interet: 0,
          session: "",
          session_nom: "",
          date_remboursement: toText(r?.dateRemboursement),
          notes: toText(r?.statut),
        };
      });
    })
  );
  return results.flat();
};

/** POST /api/remboursements { pretId, montant }. */
export const createRepayment = async (payload: any): Promise<any> => {
  const pretId = String(payload.pretId ?? payload.emprunt ?? payload.empruntId ?? payload.loanId ?? "");
  const montant = Number(payload.montant ?? payload.amount);
  const response = await api.post(WEB_ENDPOINTS.remboursements, { pretId, montant });
  return unwrap(response);
};

/** Éligibilité réelle calculée par le backend. */
export const fetchPretEligibility = async (membreId: string) => {
  const response = await api.get(WEB_ENDPOINTS.eligiblePret(membreId));
  return unwrap(response);
};
