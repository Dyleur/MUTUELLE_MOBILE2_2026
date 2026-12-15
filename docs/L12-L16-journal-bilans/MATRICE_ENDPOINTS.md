# Matrice de vérification des endpoints — L12 / L16

Responsable : **FOSSO STEPHANE (24p766)** · Format imposé par le contrat API commun (API-02 §9).
Chaque ligne n'est cochée que sur preuve : un test automatique ou une lecture de code vérifiable.

Légende des colonnes :
- **Contrat** : la route est bien celle du contrat, sans renommage.
- **Serveur** : service transactionnel, pas de calcul laissé au client.
- **Erreurs** : format `{code, message, details, horodatage}` et codes HTTP du contrat.
- **Test** : test automatique nominal + refus.
- **Écran B** : écran réel dans le frontend conservé.
- **Preuve** : test ou fichier qui l'établit.

---

## L16 — Journal, historique, dettes

| Route | Contrat | Serveur | Erreurs | Test | Écran B | Preuve |
|---|---|---|---|---|---|---|
| `GET /api/operations` | Oui | Oui | Oui 400 `FILTRE_INVALIDE`, 403 `ROLE_INTERDIT` | Oui | Oui | `journalFiltrable` · `OperationController.java` |
| `GET /api/operations/membre/{membreId}` | Oui | Oui | Oui 403 `ROLE_INTERDIT` | Oui | Oui | `historiqueCloisonneEtOrdonne`, `historiqueVideEstLegitime` · `MemberHistoryScreen.tsx` |
| `GET /api/operations/{id}` | Oui | Oui | Oui 404 `OPERATION_INTROUVABLE` | Oui | Oui | `fetchTransactionById` · `OperationController.java` |
| `GET /api/operations/{id}/ecritures-filles` | Oui (extension documentée) | Oui | Oui 404 | Oui | — | `empruntDecaisseProduitEcritureParenteEtFille` |
| `GET /api/membres/{id}/dettes` | Oui | Oui | Oui 404 `MEMBRE_INTROUVABLE` | Oui | Oui | `dettesConsolideesDuMembre`, `dettesMembreInconnu` · `DettesConsolideesCard` |

**Écriture au journal** (pas une route, mais la condition d'existence des cinq précédentes) :

| Service | Point d'écriture | Natures produites | Preuve |
|---|---|---|---|
| `VersementService.accepterVersement` | validation seule | INSCRIPTION, SOLIDARITE, EPARGNE | `versementAccepteEcritAuJournal`, `versementRefuseNeProduitAucuneEcriture`, `demandeEnAttenteNeProduitAucuneEcriture` |
| `SortieService.finaliserEmprunt` | décaissement | PRET + INTERET (écriture fille) | `empruntDecaisseProduitEcritureParenteEtFille` |
| `SortieService.confirmerMembre` | remise effective | AIDE, RETRAIT | `SortieService.java` (hooks placés après mise à jour de caisse) |
| `RemboursementService.validerRemboursement` | validation TR | REMBOURSEMENT | `RemboursementService.java` |
| `RemboursementService.appliquerPenalite` | application | PENALITE (sens SORTIE) | `penaliteEstUneSortieAuJournal` |

**Mouvement non journalisé, declaré :** la redistribution des intérêts aux épargnants
(`SortieService`, boucle sur les bénéficiaires). Sa correction passe par un montant d'écriture
à arbitrer avec le responsable des emprunts — voir la limite n° 7 du README. Les 12 autres
sites du backend qui déplacent de l'argent sont tous journalisés.

Aucun appel au journal dans `demanderInscription`, `demanderSolidarite`, `demanderEpargne`,
`refuserVersement`, `demanderPret`, `demanderAide`, `demanderRetrait`, ni dans les étapes de
décision intermédiaires — vérifiable par `grep -n "journal.enregistrer" service/*.java`
(9 occurrences, toutes dans des méthodes de validation).

## L12 — Bilans et export

| Route | Contrat | Serveur | Erreurs | Test | Écran B | Preuve |
|---|---|---|---|---|---|---|
| `GET /api/bilan/global` | Oui | Oui | Oui 403 `ROLE_INTERDIT` | Oui | Oui | `bilanGlobalSurBaseVide`, `totauxDuBilanEgalentLeJournal` · `BilanScreen.tsx` |
| `GET /api/bilan/exercice/{id}` | Oui | Oui | Oui 404 `EXERCICE_INTROUVABLE` | Oui | Oui | `totauxDuBilanEgalentLeJournal`, `bilanExerciceInconnu` |
| `GET /api/bilan/session/{id}` | Oui | Oui | Oui 403 | Oui | Oui | `bilanSessionSansEcriture`, `bilanSessionAgregeLesEcrituresDeLaSession` |
| `GET /api/bilan/{portee}/{id}/export` | Oui | Oui | Oui 400 `PORTEE_INVALIDE`, 404 | Oui | Oui | `exportImprimableProduitParLeServeur`, `porteeExportInconnueRefusee` · `pdfGenerator.ts` |

## Conformité aux règles non négociables (DG-02 §5)

| Règle | Respect | Comment c'est vérifiable |
|---|---|---|
| Un seul backend consommé | Oui | Toutes les routes ajoutées sont dans `mutuelle_web/Backend_Mutuelle` |
| Aucune route ni champ renommé | Oui | Les noms viennent du contrat ; aucun fichier existant n'a vu un nom changer |
| URL de base par variable d'environnement | Oui | `axiosInstance.ts` inchangé |
| Règles financières côté serveur | Oui | Tous les totaux viennent de `BilanService` / du journal ; les services frontend ne font aucune addition |
| Aucun montant inventé côté client | Oui | `mapBilan` et `mapOperation` projettent, ne calculent pas |
| Schéma modifié par Flyway seulement | Oui | `V23`, `V30` ; aucune donnée métier touchée |
| Aucune fonction neutralisée | Oui | `pdfGenerator.ts` ne contient plus « Non disponible avec cette base réelle » |
| Double branchement | Partiel | Écran B livré et typé. Le branchement du frontend A relève de sa fiche ; les routes sont publiées et documentées pour cela |
| Lectures d'historique remplacées | Oui | `transaction.service.ts`, `saving.service.ts` et `solidarity.service.ts` lisent le journal ; plus aucune fusion de demandes côté client |
| Preuve avant déclaration | Oui | 37 tests verts, dont 19 nouveaux ; typage frontend `tsc --noEmit` sans erreur |

## Statut final par besoin

| Besoin | Intitulé | Statut | Justification |
|---|---|---|---|
| BF-14 | Bilans global / exercice / session + export serveur | **AVT (N3) partiel** | Routes, service transactionnel, tests nominal + refus + rôle, écran B, export réel. `interetsRedistribues` reste nul tant que la redistribution n'est pas journalisée (limite n° 7) |
| BF-20 | Journal des opérations | **AVT (N3)** | Table, écriture unique à la validation, routes, tests, écran. 12 des 13 mouvements réels journalisés ; le 13ᵉ est déclaré |
| BF-21 | Vue consolidée des dettes | **AVT (N3) partiel** | Route et écran livrés ; `detteRenflouement` vaut 0 jusqu'au lot L11 (écart inscrit au registre, rien n'est inventé) |
| BF-22 | Historique du membre | **AVT (N3)** | Route cloisonnée, historique vide géré, écrans membre, Épargne et Solidarité branchés sur le journal |
