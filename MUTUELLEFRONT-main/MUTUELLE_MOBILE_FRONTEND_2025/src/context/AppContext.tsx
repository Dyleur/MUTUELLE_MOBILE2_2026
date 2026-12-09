import React, { createContext, useContext, useState, ReactNode, useEffect } from "react";
import { AppContext as AppContextData } from "../types/context.types";
import { MemberAccount } from "../types/account.types";
import { Transaction } from "../types/transaction.types";
import { Assistance } from "../types/assistance.types";
import api from "../api/axiosInstance";
import { WEB_ENDPOINTS } from "../constants/api";
import { STRINGS } from "../constants/strings";
import {
  buildMembreMap,
  mapWebExercice,
  mapWebMembre,
  mapWebParametres,
  mapWebTypeAide,
  toText,
  unwrap,
} from "../adapters/webBackendData";
import { fetchTransactions } from "../services/transaction.service";
import { fetchAssistances, fetchAssistanceTypes } from "../services/assistance.service";
import { useAuthContext } from "./AuthContext";

interface AppContextType extends Partial<AppContextData> {
  isAppLoading: boolean;
  setAppLoading: (loading: boolean) => void;
  showToast: (msg: string, type?: "success" | "error" | "info") => void;
  refreshContext: () => Promise<void>;

  // Données financières (issues des tables réelles versements/sorties)
  memberAccounts: MemberAccount[];
  transactions: Transaction[];
  assistances: Assistance[];
  refreshFinancialData: () => Promise<void>;
  globalSocialFund: number;
  triggerSchedules: () => Promise<any>;
  unavailableMessage: string;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const [isAppLoading, setAppLoading] = useState(false);
  const [contextData, setContextData] = useState<AppContextData | null>(null);
  const [memberAccounts, setMemberAccounts] = useState<MemberAccount[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [assistances, setAssistances] = useState<Assistance[]>([]);

  const authContext = useAuthContext();
  const user = authContext?.user;
  const isUserAuthenticated = !!user;

  /**
   * Construit le contexte exclusivement à partir des endpoints du backend web réel.
   * `/api/context`, `/api/accounts/*` et les sessions n'existent pas : ils ne sont pas appelés.
   */
  const loadContext = async () => {
    setAppLoading(true);
    try {
      const [exerciceRes, parametresRes, aidesRes, membresRes] = await Promise.all([
        api.get(WEB_ENDPOINTS.exerciceEnCours).catch(() => null),
        api.get(WEB_ENDPOINTS.parametres).catch(() => null),
        api.get(WEB_ENDPOINTS.aidesParametres).catch(() => null),
        api.get(WEB_ENDPOINTS.membres).catch(() => null),
      ]);

      const exercice = exerciceRes ? unwrap(exerciceRes) : null;
      const parametres = parametresRes ? unwrap(parametresRes) : null;
      const aides = aidesRes ? unwrap(aidesRes) : [];
      const membres = membresRes ? unwrap(membresRes) : [];
      const config = mapWebParametres(parametres);
      const membreMap = buildMembreMap(Array.isArray(membres) ? membres : []);

      setContextData({
        currentExercice: exercice ? mapWebExercice(exercice) : null,
        currentSession: null, // aucune table sessions dans la base réelle
        config,
        typeAssistance: (Array.isArray(aides) ? aides : []).map(mapWebTypeAide),
        borrowingCeilingIntervals: [], // pas de tranches de plafond dans la base réelle
        authenticated: isUserAuthenticated,
        email: user?.email ?? "",
        authUserId: user?.id ?? null,
        role: user?.role ?? "",
        userRefId: user?.userRefId ?? null,
        memberProfile: user?.is_membre ? user?.webProfile ?? null : null,
        adminProfile: user?.is_administrateur
          ? {
              id: user?.adminProfile?.id ?? user?.id ?? "",
              firstname: user?.first_name ?? "",
              lastname: user?.last_name ?? "",
              phone: user?.telephone ?? null,
              avatar: user?.avatar ?? null,
              pin: "", // aucun PIN dans la base réelle
              active: true,
              role: user?.role ?? "",
              intitule: user?.role ?? "",
              membre: user?.adminProfile?.membre ?? null,
            }
          : null,
        accountMutuelle: config?.caisses
          ? {
              id: toText(parametres?.id),
              savingAmount: config.caisses.epargnes,
              solidarityAmount: config.caisses.solidarites,
              borrowAmount: 0, // aucune caisse d'emprunt dans la base réelle
              registrationAmount: config.caisses.inscriptions,
              totalRegistrationAmount: 0,
              totalRenfoulement: 0,
              active: true,
            }
          : null,
        member: !!user?.is_membre,
        admin: !!user?.is_administrateur,
        globalTotalAssistances: 0,
        globalTotalTransactions: 0,
        globalTotalAssistanceAmount: 0,
      } as AppContextData);

      const webAccounts: MemberAccount[] = (Array.isArray(membres) ? membres : []).map(
        (m: any) => {
          const member = mapWebMembre(m, config);
          return {
            id: member.id,
            memberId: member.id,
            savingAmount: member.savingAmount,
            unpaidRegistrationAmount: member.unpaidRegistrationAmount,
            unpaidSolidarityAmount: member.unpaidRenfoulement,
            borrowAmount: member.borrowAmount,
            solidarityAmount: member.solidarityAmount,
            unpaidRenfoulement: member.unpaidRenfoulement,
            lastInterestDate: null,
            active: member.isActive,
            createdAt: member.createdAt,
            updatedAt: member.updatedAt,
          } as MemberAccount;
        }
      );
      setMemberAccounts(webAccounts);
      void membreMap;
    } catch (error) {
      console.error("Échec chargement du contexte réel:", error);
    } finally {
      setAppLoading(false);
    }
  };

  const loadFinancialData = async () => {
    try {
      const [txns, assts] = await Promise.all([fetchTransactions(), fetchAssistances()]);
      setTransactions(txns as any);
      setAssistances(assts);
    } catch (error) {
      console.error("Échec chargement des opérations réelles:", error);
    }
  };

  useEffect(() => {
    if (isUserAuthenticated) {
      loadContext();
      loadFinancialData();
    } else {
      setContextData(null);
      setMemberAccounts([]);
      setTransactions([]);
      setAssistances([]);
    }
  }, [isUserAuthenticated, user?.id]);

  const showToast = (msg: string, type: "success" | "error" | "info" = "info") => {
    if (type === "error") console.error(msg);
    else console.log(`[TOAST] ${msg}`);
  };

  const refreshContext = async () => {
    await loadContext();
  };

  const refreshFinancialData = async () => {
    await Promise.all([loadContext(), loadFinancialData()]);
  };

  const triggerSchedules = async () => {
    throw new Error(STRINGS.notAvailableWithRealBackend);
  };

  // Caisse de solidarité réelle (parametres_generaux.caisse_solidarites)
  const globalSocialFund = Number(
    (contextData as any)?.accountMutuelle?.solidarityAmount ?? 0
  );

  return (
    <AppContext.Provider
      value={{
        isAppLoading,
        setAppLoading,
        showToast,
        refreshContext,
        memberAccounts,
        transactions,
        assistances,
        refreshFinancialData,
        globalSocialFund,
        triggerSchedules,
        unavailableMessage: STRINGS.notAvailableWithRealBackend,
        ...(contextData || {}),
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useAppContext must be used within AppProvider");
  return ctx;
};
