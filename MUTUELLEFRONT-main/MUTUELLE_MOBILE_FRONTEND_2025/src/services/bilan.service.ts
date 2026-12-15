/**
 * Bilans et export — lot L12 (BF-14).
 *
 * Les trois portées de bilan sont calculées par le serveur ; l'interface ne
 * recompose aucun total. L'export est le document produit par le serveur :
 * le client se contente de l'imprimer ou de le partager.
 *
 * Routes du Contrat API commun (API-02 §6.9) :
 *   GET /api/bilan/global
 *   GET /api/bilan/exercice/{id}
 *   GET /api/bilan/session/{id}
 *   GET /api/bilan/{portee}/{id}/export
 */
import api from "../api/axiosInstance";
import { WEB_ENDPOINTS } from "../constants/api";
import { unwrap } from "../adapters/webBackendData";
import type { Bilan, PorteeBilan } from "../types/bilan.types";

/**
 * Segment d'identifiant utilisé pour la portée globale. Le chemin du contrat
 * impose trois segments ({portee}/{id}/export) ; en portée globale le serveur
 * n'interprète pas ce segment.
 */
export const ID_PORTEE_GLOBALE = "courant";

const asNumber = (valeur: unknown): number => {
  if (typeof valeur === "number" && Number.isFinite(valeur)) return valeur;
  if (typeof valeur === "string" && valeur.trim() !== "") {
    const n = Number(valeur);
    if (Number.isFinite(n)) return n;
  }
  return 0;
};

/** Projection fidèle : chaque bloc absent de la réponse reste absent ici. */
const mapBilan = (brut: any): Bilan => ({
  portee: brut?.portee,
  porteeId: brut?.porteeId ?? null,
  porteeLibelle: String(brut?.porteeLibelle ?? ""),
  periode: brut?.periode
    ? { debut: brut.periode.debut ?? null, fin: brut.periode.fin ?? null }
    : null,
  natures: Array.isArray(brut?.natures)
    ? brut.natures.map((ligne: any) => ({
        type: ligne?.type,
        sens: ligne?.sens,
        montant: asNumber(ligne?.montant),
        nombre: asNumber(ligne?.nombre),
      }))
    : [],
  totalEntrees: asNumber(brut?.totalEntrees),
  totalSorties: asNumber(brut?.totalSorties),
  resultat: asNumber(brut?.resultat),
  caisses: brut?.caisses
    ? {
        inscription: asNumber(brut.caisses.inscription),
        solidarite: asNumber(brut.caisses.solidarite),
        epargne: asNumber(brut.caisses.epargne),
        total: asNumber(brut.caisses.total),
      }
    : null,
  tresor: brut?.tresor
    ? {
        totalEpargnes: asNumber(brut.tresor.totalEpargnes),
        totalInterets: asNumber(brut.tresor.totalInterets),
      }
    : null,
  dettes: brut?.dettes
    ? {
        detteInscription: asNumber(brut.dettes.detteInscription),
        detteSolidarite: asNumber(brut.dettes.detteSolidarite),
        detteEmprunt: asNumber(brut.dettes.detteEmprunt),
        total: asNumber(brut.dettes.total),
      }
    : null,
  effectifs: brut?.effectifs
    ? {
        total: asNumber(brut.effectifs.total),
        actifs: asNumber(brut.effectifs.actifs),
        inactifs: asNumber(brut.effectifs.inactifs),
      }
    : null,
  pretsEnCours: brut?.pretsEnCours
    ? {
        nombre: asNumber(brut.pretsEnCours.nombre),
        montantTotal: asNumber(brut.pretsEnCours.montantTotal),
        resteDu: asNumber(brut.pretsEnCours.resteDu),
      }
    : null,
  session: brut?.session
    ? {
        agapePreleve: asNumber(brut.session.agapePreleve),
        aidesVersees: asNumber(brut.session.aidesVersees),
        interetsAccumules: asNumber(brut.session.interetsAccumules),
        interetsRedistribues: asNumber(brut.session.interetsRedistribues),
      }
    : null,
  calculeLe: String(brut?.calculeLe ?? ""),
});

/** Bilan global : caisses, trésor, dettes, prêts en cours, effectifs. */
export const fetchBilanGlobal = async (): Promise<Bilan> => {
  const reponse = await api.get(WEB_ENDPOINTS.bilanGlobal);
  return mapBilan(unwrap(reponse));
};

/** Bilan d'un exercice : entrées, sorties, renflouement, résultat. */
export const fetchBilanExercice = async (exerciceId: string): Promise<Bilan> => {
  const reponse = await api.get(WEB_ENDPOINTS.bilanExercice(exerciceId));
  return mapBilan(unwrap(reponse));
};

/** Bilan d'une session : agapè, aides, intérêts accumulés et redistribués. */
export const fetchBilanSession = async (sessionId: string): Promise<Bilan> => {
  const reponse = await api.get(WEB_ENDPOINTS.bilanSession(sessionId));
  return mapBilan(unwrap(reponse));
};

/** Aiguillage par portée, utilisé par l'écran Bilan. */
export const fetchBilan = async (portee: PorteeBilan, id?: string): Promise<Bilan> => {
  if (portee === "global") return fetchBilanGlobal();
  if (!id) {
    throw new Error("Sélectionnez un exercice ou une session avant d'afficher le bilan.");
  }
  return portee === "exercice" ? fetchBilanExercice(id) : fetchBilanSession(id);
};

/**
 * Récupère le document imprimable produit par le serveur.
 * Retourne le contenu brut, sans aucune transformation.
 */
export const fetchExportBilan = async (
  portee: PorteeBilan,
  id?: string
): Promise<string> => {
  const identifiant = portee === "global" ? ID_PORTEE_GLOBALE : id;
  if (!identifiant) {
    throw new Error("Sélectionnez un exercice ou une session avant d'exporter le bilan.");
  }

  const reponse: any = await api.get(WEB_ENDPOINTS.bilanExport(portee, identifiant), {
    responseType: "text",
    // Le serveur renvoie un document, pas une enveloppe JSON : on empêche
    // l'intercepteur de tenter une interprétation de champ `success`.
    transformResponse: [(donnees: any) => donnees],
    headers: { Accept: "text/html" },
  });

  const document = typeof reponse === "string" ? reponse : reponse?.data;
  if (typeof document !== "string" || document.trim() === "") {
    throw new Error("Le serveur n'a renvoyé aucun document à imprimer.");
  }
  return document;
};
