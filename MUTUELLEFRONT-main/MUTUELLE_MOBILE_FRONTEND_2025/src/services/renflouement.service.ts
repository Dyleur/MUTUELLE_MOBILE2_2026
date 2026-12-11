import { RenflouementData } from "../types/renflouement.types";
import { unavailableMessage } from "../adapters/webBackendData";

/**
 * Aucun table ni endpoint de renflouement dans le backend web réel.
 * L'écran dédié affiche explicitement cette indisponibilité.
 */

const emptyData: RenflouementData = {
  pastRenfoulements: [],
  currentSimulation: {
    exerciceName: "",
    estimatedTotalToDistributeAmount: null,
    estimatedBaseMembersCount: 0,
    estimatedUnitAmount: null,
    estimatedDistributedMembersCount: 0,
    estimatedExpectedTotalAmount: null,
    isPossible: false,
    message: unavailableMessage,
  },
  accountMembers: [],
  paymentTransactions: [],
};

export const fetchRenflouements = async (): Promise<RenflouementData> => emptyData;

export const fetchRenflouementStats = async (): Promise<any> => ({
  totalamount: 0,
  count: 0,
  message: unavailableMessage,
});

export const createRenflouementPayment = async (_payload: any): Promise<any> => {
  throw new Error(unavailableMessage);
};
