# Preuve de livraison — Navigation, composants communs, écran pilote

Date : 2026-12-11

## 1. Contrôles exécutés

| Contrôle | Commande | Résultat observé |
|---|---|---|
| Typage TypeScript (strict) | `npx tsc --noEmit -p .` | **0 erreur** (code de sortie 0) |
| Construction du bundle (tous les imports résolus) | `npx expo export --platform web` | **OK** : 1 bundle web de 2,22 Mo |
| Classification des erreurs | script de 14 cas sur `classifyServerError` | **14/14** : réseau, délai, 500 et 503 → panne ; 401, 403 et lecture seule → droit insuffisant ; 400 `success:false`, 409 et Error JS → refus métier ; 400 de validation Spring et saisie → entrée invalide ; message technique masqué |
| Garde-fou de périmètre | liste des fichiers modifiés | **Aucun** fichier modifié dans `src/services`, `src/types`, `src/api`, `src/adapters`, `constants/api.ts` (routes), `utils/roles.ts`, `utils/formatters.ts` ou `utils/numberUtils.ts` |
| Routes HTTP du backend | — | **Aucune modification** du backend |

## 2. Correspondance écran / service / route (périmètre livré)

| Écran | Service | Route au contrat | Appel observé |
|---|---|---|---|
| SavingsScreen (pilote), liste | saving.fetchSavings, member.fetchAllMembers | GET `/api/membres`, GET `/api/versements?raison=epargne`, GET `/api/sorties` | ⏳ non observé (backend arrêté) |
| SavingsScreen, dépôt | saving.createSaving | POST `/api/versements/epargne` | ⏳ |
| SavingsScreen, retrait | saving.createSaving | POST `/api/sorties/demande-retrait` | ⏳ |
| SavingsScreen, détail membre | member.fetchMemberFullData | GET `/api/membres/{id}` | ⏳ |
| AdminHistoryScreen | transaction.fetchTransactions | GET `/api/membres`, `/api/versements`, `/api/sorties` | ⏳ |
| ManagementHubScreen | — (registre local) | aucune | sans objet |
| SessionsScreen, BilansScreen, RenflouementScreen | — | aucune (en attente de contrat) | sans objet : aucun appel émis |
| ChatbotScreen / ChatbotFAB | chatbot (Gemini, client) | hors contrat | sans objet |

**À compléter.** Le backend canonique n'était pas lancé pendant la livraison : aucun `.env` présent, aucun conteneur actif, `localhost:8080` et `10.97.145.254:8080` injoignables. Les résultats d'appel seront relevés avec le script ci-dessous, une fois `docker compose up` exécuté dans `mutuelle_web/Backend_Mutuelle`.

```bash
BASE=http://localhost:8080
for r in /api/membres "/api/versements?raison=epargne" /api/sorties /api/versements /api/exercices/en-cours /api/parametres; do
  printf "%-40s " "$r"; curl -s -o /tmp/r.json -w "%{http_code}  " "$BASE$r"; head -c 120 /tmp/r.json; echo
done
```

## 3. Recette manuelle à dérouler (avec backend)
1. **Membre** :
   - parcourir les onglets Accueil, Historique, Assistant et Profil ;
   - ouvrir Sessions (badge « En attente de contrat »), Profil (en-tête) et Notifications ;
   - vérifier que le retour fonctionne partout.
2. **Secrétaire Générale** :
   - parcourir les onglets Accueil, Gestion, Renflouement et Paramètres ;
   - ouvrir les 13 entrées de Gestion ; chacune doit s'ouvrir et permettre le retour.
3. **Président / Trésorier** :
   - parcourir les onglets Tableau de bord, Modules, Bilans et Paramètres ;
   - dans Épargne, un appui sur « Dépôt » doit afficher « Droit insuffisant ».
4. **Épargne, chaque état** :
   - chargement ;
   - vide (recherche sans résultat) ;
   - refus métier (retrait supérieur au solde côté backend) ;
   - panne (backend arrêté) : la modale propose « Réessayer ».
