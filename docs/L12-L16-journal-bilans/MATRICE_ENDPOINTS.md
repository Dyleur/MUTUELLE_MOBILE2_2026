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
| `GET /api/operations` | ✅ | ✅ | ✅ 400 `FILTRE_INVALIDE`, 403 `ROLE_INTERDIT` | ✅ | ✅ | `journalFiltrable` · `OperationController.java` |
| `GET /api/operations/membre/{membreId}` | ✅ | ✅ | ✅ 403 `ROLE_INTERDIT` | ✅ | ✅ | `historiqueCloisonneEtOrdonne`, `historiqueVideEstLegitime` · `MemberHistoryScreen.tsx` |
| `GET /api/operations/{id}` | ✅ | ✅ | ✅ 404 `OPERATION_INTROUVABLE` | ✅ | ✅ | `fetchTransactionById` · `OperationController.java` |
| `GET /api/operations/{id}/ecritures-filles` | ✅ (extension documentée) | ✅ | ✅ 404 | ✅ | — | `empruntDecaisseProduitEcritureParenteEtFille` |
| `GET /api/membres/{id}/dettes` | ✅ | ✅ | ✅ 404 `MEMBRE_INTROUVABLE` | ✅ | ✅ | `dettesConsolideesDuMembre`, `dettesMembreInconnu` · `DettesConsolideesCard` |

**Écriture au journal** (pas une route, mais la condition d'existence des cinq précédentes) :

| Service | Point d'écriture | Natures produites | Preuve |
|---|---|---|---|
| `VersementService.accepterVersement` | validation seule | INSCRIPTION, SOLIDARITE, EPARGNE | `versementAccepteEcritAuJournal`, `versementRefuseNeProduitAucuneEcriture`, `demandeEnAttenteNeProduitAucuneEcriture` |
| `SortieService.finaliserEmprunt` | décaissement | PRET + INTERET (écriture fille) | `empruntDecaisseProduitEcritureParenteEtFille` |
| `SortieService.confirmerMembre` | remise effective | AIDE, RETRAIT | `SortieService.java` (hooks placés après mise à jour de caisse) |
| `RemboursementService.validerRemboursement` | validation TR | REMBOURSEMENT | `RemboursementService.java` |
| `RemboursementService.appliquerPenalite` | application | PENALITE | `RemboursementService.java` |

Aucun appel au journal dans `demanderInscription`, `demanderSolidarite`, `demanderEpargne`,
`refuserVersement`, `demanderPret`, `demanderAide`, `demanderRetrait`, ni dans les étapes de
décision intermédiaires — vérifiable par `grep -n "journal.enregistrer" service/*.java`
(9 occurrences, toutes dans des méthodes de validation).

## L12 — Bilans et export

| Route | Contrat | Serveur | Erreurs | Test | Écran B | Preuve |
|---|---|---|---|---|---|---|
| `GET /api/bilan/global` | ✅ | ✅ | ✅ 403 `ROLE_INTERDIT` | ✅ | ✅ | `bilanGlobalSurBaseVide`, `totauxDuBilanEgalentLeJournal` · `BilanScreen.tsx` |
| `GET /api/bilan/exercice/{id}` | ✅ | ✅ | ✅ 404 `EXERCICE_INTROUVABLE` | ✅ | ✅ | `totauxDuBilanEgalentLeJournal`, `bilanExerciceInconnu` |
| `GET /api/bilan/session/{id}` | ✅ | ✅ | ✅ 403 | ✅ | ✅ | `bilanSessionSansEcriture`, `bilanSessionAgregeLesEcrituresDeLaSession` |
| `GET /api/bilan/{portee}/{id}/export` | ✅ | ✅ | ✅ 400 `PORTEE_INVALIDE`, 404 | ✅ | ✅ | `exportImprimableProduitParLeServeur`, `porteeExportInconnueRefusee` · `pdfGenerator.ts` |

## Conformité aux règles non négociables (DG-02 §5)

| Règle | Respect | Comment c'est vérifiable |
|---|---|---|
| Un seul backend consommé | ✅ | Toutes les routes ajoutées sont dans `mutuelle_web/Backend_Mutuelle` |
| Aucune route ni champ renommé | ✅ | Les noms viennent du contrat ; aucun fichier existant n'a vu un nom changer |
| URL de base par variable d'environnement | ✅ | `axiosInstance.ts` inchangé |
| Règles financières côté serveur | ✅ | Tous les totaux viennent de `BilanService` / du journal ; les services frontend ne font aucune addition |
| Aucun montant inventé côté client | ✅ | `mapBilan` et `mapOperation` projettent, ne calculent pas |
| Schéma modifié par Flyway seulement | ✅ | `V23`, `V30` ; aucune donnée métier touchée |
| Aucune fonction neutralisée | ✅ | `pdfGenerator.ts` ne contient plus « Non disponible avec cette base réelle » |
| Double branchement | ⚠️ partiel | Écran B livré et typé. Le branchement du frontend A relève de sa fiche ; les routes sont publiées et documentées pour cela |
| Preuve avant déclaration | ✅ | 37 tests verts, dont 19 nouveaux ; typage frontend `tsc --noEmit` sans erreur |

## Statut final par besoin

| Besoin | Intitulé | Statut | Justification |
|---|---|---|---|
| BF-14 | Bilans global / exercice / session + export serveur | **AVT (N3)** | Routes, service transactionnel, tests nominal + refus + rôle, écran B, export réel |
| BF-20 | Journal des opérations | **AVT (N3)** | Table, écriture unique à la validation, routes, tests, écran |
| BF-21 | Vue consolidée des dettes | **AVT (N3) partiel** | Route et écran livrés ; `detteRenflouement` vaut 0 jusqu'au lot L11 (écart inscrit au registre, rien n'est inventé) |
| BF-22 | Historique du membre | **AVT (N3)** | Route cloisonnée, historique vide géré, écran membre branché sur le journal |
