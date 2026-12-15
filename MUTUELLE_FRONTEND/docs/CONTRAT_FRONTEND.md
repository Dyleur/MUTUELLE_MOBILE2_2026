# Contrat frontend ↔ backend

Source : `src/api/contract.ts` (aligné sur les 75 routes servies par `mutuelle_web/Backend_Mutuelle`).
Services : `src/services/api.ts`. Types : `src/types.ts` (recopiés des entités/DTO Java).

## Écran → route

| Écran | Lectures | Écritures (Secrétaire générale) |
|---|---|---|
| Connexion | — | POST /api/auth/login-administration · POST /api/auth/login-membre |
| Accueil SG / Tableau de bord PR | GET /api/bilan/global · /api/membres · /api/operations · /api/exercices/en-cours | — |
| Membres | GET /api/membres · /api/membres/{id} · /{id}/dettes · /{membreId}/solde-total | POST /api/membres · PUT /api/membres/{id} · PATCH /{id}/desactiver · /{id}/reactiver |
| Inscriptions / Solidarité / Épargne | GET /api/versements?raison= · /api/parametres | POST /api/versements/{inscription,solidarite,epargne} · /{id}/accepter · /{id}/refuser · POST /api/sorties/demande-retrait |
| Emprunts | GET /api/prets · /api/bilan/global · /{membreId}/eligible-pret · /api/prets/{id}/remboursements · /api/sorties | POST /api/sorties/demande-pret · /api/sorties/{id}/accepter-sg · refuser-sg · accepter-tr · refuser-tr · confirmer-membre · POST /api/prets/{id}/appliquer-penalite · /api/prets/verifier-echeances |
| Remboursements | GET /api/remboursements/en-attente · /api/prets | POST /api/remboursements · /{id}/valider · /{id}/refuser |
| Assistance | GET /api/aides-parametres · /{membreId}/eligible-aide · /api/sorties | POST/PUT/DELETE /api/aides-parametres · POST /api/sorties/demande-aide (+ décisions) |
| Exercices | GET /api/exercices · /en-cours | POST /api/exercices/ouvrir · ouvrir-force · cloturer |
| Paramètres | GET /api/parametres | PUT /api/parametres |
| Rapports financiers | GET /api/bilan/global · /api/bilan/exercice/{id} · /api/exercices | GET /api/bilan/{portee}/{id}/export (document du serveur) |
| Historique (admin) | GET /api/operations · /{id}/ecritures-filles | — |
| Accueil membre | GET /api/membres/{id} · /solde-total · /dettes · /prets · /api/operations/membre/{id} | — |
| Historique membre | GET /api/operations/membre/{id} | — |
| Profil (membre) | GET /api/membres/{id} | POST /{id}/modifier-mot-de-passe · /{id}/couriel/demande · /{id}/couriel/confirmer |
| Sessions, Renflouement, Assistant | — (non servies) | — |

## Écarts avec le document « Contrat API commun »

| Contrat | Backend connecté | Traitement |
|---|---|---|
| DELETE /api/membres/{id} | PATCH /api/membres/{id}/desactiver (+ reactiver) | route du backend utilisée |
| POST /api/membres/{id}/demander-changement-courriel, /confirmer-courriel | POST /api/membres/{id}/couriel/demande, /couriel/confirmer | route du backend utilisée |
| /api/auth/moi, /deconnexion, /renouveler, /login-pin, /api/membres/{id}/definir-pin | absentes ; la connexion ne renvoie pas de jeton | session conservée sur l'appareil ; `Authorization` prêt pour un futur jeton |
| /api/sessions/*, /api/renflouements/* | absentes | badge « En attente de contrat » |
| /api/assistant/etat, /api/assistant/message | absentes | assistant affiché en attente ; aucune clé côté client |
| GET /api/prets/{id} | absente | détail lu dans la liste des prêts et /api/prets/{id}/remboursements |
| Format d'erreur unique (code, message, details) | trois formes : `{success:false,message}`, `ErreurResponse`, `EligibilityResponse` (400) | toutes lues par `classifyServerError` |

## Règles respectées
- Aucun calcul financier dans les écrans : soldes, dettes, plafonds, bilans et caisses viennent du serveur (seuls des comptages d'éléments sont faits pour l'affichage).
- Aucune route inventée ; une route non servie n'est jamais appelée.
- Aucun texte d'indisponibilité : badge « En attente de contrat ».
- Toute écriture : `ConfirmDialog` → appel → relecture (`invalidateQueries`) → message de succès ; erreurs via le composant unique (`useServerError`).
