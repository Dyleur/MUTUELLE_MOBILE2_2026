import { Session } from "../types/session.types";
import { unavailableMessage } from "../adapters/webBackendData";

/**
 * Le schéma réel (Flyway V1→V20) ne contient aucune table de sessions :
 * l'exercice est la seule période comptable. Ces fonctions ne font aucun appel
 * réseau afin de ne jamais interroger un endpoint inexistant.
 */

export const fetchSessions = async (): Promise<Session[]> => [];

export const fetchSessionById = async (_id: string): Promise<Session> => {
  throw new Error(unavailableMessage);
};

export const createSession = async (_sessionData: any): Promise<Session> => {
  throw new Error(unavailableMessage);
};

export const updateSession = async (_id: string, _updates: any): Promise<Session> => {
  throw new Error(unavailableMessage);
};

export const closeSession = async (_id: string): Promise<Session> => {
  throw new Error(unavailableMessage);
};

export const deleteSession = async (_id: string): Promise<void> => {
  throw new Error(unavailableMessage);
};
