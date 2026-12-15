# Fiche de lot — L16 Journal / historique / dettes · L12 Bilans et export

| | |
|---|---|
| **Responsable** | FOSSO STEPHANE — matricule 24p766 |
| **Fiche de travail** | PB-02 §11, Fiche 7 « journal, historique et bilans » |
| **Lots** | L16 (journal des opérations, historique, dettes consolidées) · L12 (bilans et export) |
| **Besoins couverts** | BF-20, BF-21, BF-22 (L16) · BF-14 (L12) |
| **Branche** | `feat/L12-L16-journal-bilans` |
| **Backend** | `mutuelle_web/Backend_Mutuelle` (backend canonique, DG-02 §5) |
| **Frontend** | B — `MUTUELLEFRONT-main/MUTUELLE_MOBILE_FRONTEND_2025` |
| **Statut déclaré** | **AVT (N3)** pour BF-20, BF-22 · **AVT (N3) partiel** pour BF-14 et BF-21 (voir « Limites ») |

---

## 1. Problème constaté avant le lot

| Constat | Vérification |
|---|---|
| Aucune table d'opérations : l'historique était reconstitué **dans le client** en fusionnant `/api/versements` et `/api/sorties`. | `src/services/transaction.service.ts` (avant ce lot) appelait les trois routes et concaténait les listes. |
| Les demandes **en attente** et **refusées** apparaissaient donc comme des mouvements financiers. | `mapWebVersement` / `mapWebSortie` ne lisaient pas le statut. |
| Aucune route de bilan n'existait côté serveur. | `grep -r "/api/bilan" Backend_Mutuelle/src/main` → aucun résultat avant ce lot. |
| L'export était **neutralisé** : `Alert.alert("Export indisponible", "Non disponible avec cette base réelle")`. | `src/utils/pdfGenerator.ts` (avant ce lot). Une fonction neutralisée vaut N0 (DG-02 §5). |
| Aucune vue consolidée des dettes : les trois dettes étaient lues séparément, écran par écran. | Aucune route `/api/membres/{id}/dettes`. |

## 2. Cause

Le modèle de données ne contenait aucune trace **durable et unique** d'un mouvement financier
validé. Chaque écran recomposait sa propre vérité à partir des tables de demandes, ce qui rend
impossible à la fois un historique fiable et un bilan rapprochable.

## 3. Solution retenue

Une table **`operations`** — le journal — alimentée par un point d'écriture unique
(`JournalOperationService`), appelé par chaque service métier **au moment de la validation
d'une opération, jamais à la création d'une demande**. L'historique et les trois bilans se
lisent ensuite exclusivement dans ce journal.

### Structure du journal

| Colonne | Rôle |
|---|---|
| `type_operation` | Nature parmi 11 valeurs (INSCRIPTION, SOLIDARITE, EPARGNE, RETRAIT, PRET, REMBOURSEMENT, AIDE, AGAPE, INTERET, PENALITE, RENFLOUEMENT) |
| `sens` | ENTREE / SORTIE |
| `caisse` | INSCRIPTION / SOLIDARITE / EPARGNE |
| `montant` | > 0, contrainte CHECK |
| `membre_id` | Nullable : une écriture de niveau mutuelle (agapè, intérêt retenu) n'est pas nominative |
| `exercice_id` | Obligatoire : toute écriture est rattachée à un exercice |
| `session_id` | Référence souple, **sans clé étrangère** : la table des sessions relève du lot L5 |
| `reference_type` + `reference_id` | Remontée vers la ressource d'origine (versement, sortie, remboursement…) |
| `operation_parente_id` | Chaînage parent/enfant : l'intérêt retenu est fils du décaissement |
| `libelle`, `date_operation` | Lisibilité et horodatage |

Toutes les colonnes sont `updatable = false` côté JPA : une écriture ne se corrige pas, elle
se complète. Un index unique `(type_operation, reference_type, reference_id)` plus un garde-fou
applicatif empêchent le rejeu.

## 4. Fichiers

### Backend — migrations

| Fichier | Contenu |
|---|---|
| `db/migration/V23__create_journal_operations.sql` | Création de `operations`, contraintes CHECK, index unique de rejeu. Rollback documenté en tête. |
| `db/migration/V30__index_restitution_bilans_historique.sql` | 6 index de restitution (membre+date, exercice+type, session+type, date, type+sens, parente). **Structure seule.** |

Aucune des deux migrations ne crée, ne modifie ni ne supprime une donnée métier (DG-02 §9).

### Backend — code

| Fichier | Rôle |
|---|---|
| `entity/Operation.java`, `TypeOperation.java`, `SensOperation.java`, `CaisseOperation.java` | Entité du journal et ses énumérations |
| `repository/OperationRepository.java` | Lectures, recherche filtrée, agrégations de bilan |
| `service/JournalOperationService.java` | **Point d'écriture unique**, transactionnel, résistant au rejeu |
| `service/BilanService.java` | Bilans global / exercice / session |
| `service/BilanExportService.java` | Document imprimable **produit par le serveur** |
| `service/DettesMembreService.java` | Vue consolidée des dettes (BF-21) |
| `controller/OperationController.java` | Routes `/api/operations*` |
| `controller/BilanController.java` | Routes `/api/bilan*` |
| `controller/DettesMembreController.java` | Route `/api/membres/{id}/dettes` |
| `dto/OperationResponse.java`, `BilanResponse.java`, `DettesResponse.java`, `ErreurResponse.java` | Projections conformes au contrat ; aucune entité n'est renvoyée brute |
| `config/PolitiqueAcces.java` | Amorce de contrôle d'accès (rôles déclarés par route) |

### Backend — fichiers existants modifiés

| Fichier | Modification |
|---|---|
| `service/VersementService.java` | 3 écritures au journal dans `accepterVersement` **seulement** (inscription, solidarité, épargne) |
| `service/SortieService.java` | `PRET` + écriture fille `INTERET` au décaissement ; `AIDE` et `RETRAIT` à la confirmation |
| `service/RemboursementService.java` | `REMBOURSEMENT` à la validation ; `PENALITE` à l'application |
| `test/ApiApplicationTests.java` | La fixture purge le journal avant les membres (intégrité référentielle) |

Aucune route existante n'a été renommée, aucun champ existant n'a changé de nom (DG-02 §5).

### Frontend B

| Fichier | Rôle |
|---|---|
| `types/operation.types.ts`, `types/bilan.types.ts` | Miroir des DTO du contrat |
| `services/operation.service.ts`, `services/bilan.service.ts` | Appels aux routes du contrat |
| `hooks/useOperations.ts`, `hooks/useBilan.ts` | États chargement / erreur / vide / succès |
| `services/transaction.service.ts` | **Réécrit** : lit le journal au lieu de fusionner versements + sorties |
| `screens/admin/BilanScreen.tsx` | Écran Bilan : 3 portées + export |
| `navigation/TabNavigator.tsx` | 4ᵉ onglet « Bilan » pour les comptes à responsabilité |
| `utils/pdfGenerator.ts` | **Dé-neutralisé** : récupère le document du serveur, puis impression / partage |
| `services/saving.service.ts` | **Réécrit** : les mouvements d'épargne viennent du journal, plus de fusion versements + sorties |
| `services/solidarity.service.ts` | **Réécrit** : les tranches de solidarité viennent du journal |
| `constants/api.ts` | Chemins du contrat ajoutés à `WEB_ENDPOINTS` |
| `types/index.ts`, `types/transaction.types.ts` | Union de types étendue à RETRAIT et PENALITE (natures réellement présentes au journal) |

## 5. Routes livrées

Voir `MATRICE_ENDPOINTS.md` pour la matrice de vérification complète.

| Méthode | Route | Rôles | Besoin |
|---|---|---|---|
| GET | `/api/operations` | Postes | BF-20 |
| GET | `/api/operations/membre/{membreId}` | Tous (le membre ne voit que les siennes) | BF-22 |
| GET | `/api/operations/{id}` | Postes | BF-20 |
| GET | `/api/operations/{id}/ecritures-filles` | Postes | BF-20 |
| GET | `/api/membres/{id}/dettes` | Tous | BF-21 |
| GET | `/api/bilan/global` | Postes | BF-14 |
| GET | `/api/bilan/exercice/{id}` | Postes | BF-14 |
| GET | `/api/bilan/session/{id}` | Postes | BF-14 |
| GET | `/api/bilan/{portee}/{id}/export` | Postes | BF-14 |

## 6. Tests et preuves

Classe : `src/test/java/com/mutuelle/api/JournalEtBilanTests.java` — **20 tests**.
Base isolée H2 en mémoire : aucune écriture ne touche la base réelle (DG-02 §9).

| Catégorie | Test | Vérifie |
|---|---|---|
| Nominal | `versementAccepteEcritAuJournal` | Nature, sens, caisse, montant, membre, exercice, référence, horodatage |
| Refus | `versementRefuseNeProduitAucuneEcriture` | Un refus ne produit **aucune** écriture |
| Refus | `demandeEnAttenteNeProduitAucuneEcriture` | Une demande en attente n'est pas un mouvement |
| Refus | `montantInvalideRefuse` | Montant nul ou négatif rejeté |
| Refus | `ecritureSansExerciceRefusee` | Écriture non rattachée rejetée |
| Rejeu | `rejeuNeDupliquePasLEcriture` | Deux appels, une seule écriture |
| Historique | `historiqueCloisonneEtOrdonne` | Cloisonnement par membre + ordre décroissant |
| Historique | `historiqueVideEstLegitime` | Historique vide = résultat, pas erreur |
| Journal | `journalFiltrable` | Filtres type / sens / exercice |
| Bilan | `bilanGlobalSurBaseVide` | Totaux nuls, lecture normale |
| Bilan | `totauxDuBilanEgalentLeJournal` | **Rapprochement bilan ↔ journal** |
| Bilan | `bilanExerciceInconnu` | Ressource absente (404), pas fonction indisponible |
| Bilan | `bilanSessionSansEcriture` | Session sans mouvement : zéros, pas d'erreur |
| Bilan | `bilanSessionAgregeLesEcrituresDeLaSession` | Agapè + aides agrégés par session |
| Bilan | `porteeExportInconnueRefusee` | Portée contrôlée par le serveur |
| Export | `exportImprimableProduitParLeServeur` | Document autonome, totaux présents, aucun script |
| Dettes | `dettesConsolideesDuMembre` | Trois dettes séparées, total = somme |
| Dettes | `dettesMembreInconnu` | Ressource absente |
| Chaîne | `empruntDecaisseProduitEcritureParenteEtFille` | PRET (sortie, caisse Épargne) + INTERET fils à 3 % |
| Sens | `penaliteEstUneSortieAuJournal` | La pénalité est une SORTIE : elle ne gonfle pas les entrées du bilan |

### Résultat d'exécution

```
mvn test
Tests run: 18, Failures: 0, Errors: 0, Skipped: 0 -- ApiApplicationTests
Tests run: 20, Failures: 0, Errors: 0, Skipped: 0 -- JournalEtBilanTests
Tests run: 38, Failures: 0, Errors: 0, Skipped: 0
BUILD SUCCESS
```

Aucune régression sur la suite existante après instrumentation des trois services.

## 7. Limites, écarts et points ouverts

Déclarés ici plutôt que dissimulés, conformément à DG-02 §2 et §12.

1. **Numérotation Flyway.** Le plan de migration (DG-02 §8) attribue V21 aux sessions, mais
   `V21__harden_exercices_parametres_constraints.sql` existe déjà dans le dépôt. J'ai conservé
   les numéros **V23** et **V30** prévus pour mes lots ; les numéros intermédiaires restent à
   leurs propriétaires. **Risque d'ordre de migration à arbitrer par le chef de groupe avant
   l'intégration.**

2. **Dette de renflouement (BF-21) — écart de modèle.** `ExerciceService.ouvrirExercice`
   ajoute aujourd'hui la part de renflouement **directement** à `dette_inscription` et
   `dette_solidarite` : la base réelle ne contient aucune dette de renflouement distincte. La
   route expose donc `detteRenflouement` calculée depuis les écritures `RENFLOUEMENT` du
   journal, soit **0 tant que le lot L11 n'a pas livré sa table**. Rien n'est inventé ; l'écart
   est inscrit au registre. BF-21 est déclaré **AVT partiel** pour cette raison.

3. **Nombre de caisses.** Le rapport de référence décrit 2 caisses ; la base réelle en a 3
   (`caisse_inscriptions`, `caisse_solidarites`, `caisse_epargnes`). Aucune colonne n'a été
   renommée : l'énumération `CaisseOperation` suit la base, l'écart est documenté.

4. **Contrôle d'accès.** `SecurityConfig` est encore en `permitAll` (identité et jetons = lot
   L1). `PolitiqueAcces` déclare les rôles attendus par route et les applique dès qu'une
   identité vérifiée existe ; il **ne déduit aucune identité d'un en-tête non signé**. Une
   seule méthode (`identiteCourante`) sera à remplacer quand L1 livrera. Tant que L1 n'est pas
   livré, le cas « rôle interdit » est couvert au niveau du service et du contrôleur, pas par
   une authentification réelle.

5. **Format de l'export.** Le document imprimable est du **HTML autonome produit par le
   serveur** (aucun script embarqué), que le client convertit en PDF via `expo-print`. Un
   rendu PDF natif côté serveur exigerait une nouvelle dépendance Maven : point ouvert soumis
   au chef de groupe, le chemin public ne changerait pas.

6. **Bilan de session.** Les sessions relèvent du lot L5. `operations.session_id` est une
   référence souple sans clé étrangère, et `bilanSession` agrège les écritures déjà rattachées.
   Une session sans mouvement renvoie **200 avec des totaux nuls** — un résultat légitime,
   jamais un écran neutralisé.

7. **Redistribution des intérêts : non journalisée — point ouvert.**
   `SortieService` crédite l'`interet` de chaque épargnant au prorata, au moment de l'octroi
   de l'emprunt. Ce mouvement **n'est pas inscrit au journal**, pour une raison précise : le
   corriger suppose de revoir le montant de l'écriture `PRET` (aujourd'hui le montant brut de
   l'emprunt, alors que la caisse ne perd que 97 %), sous peine de compter deux fois les 3 %.
   Changer un montant déjà en place dépasse ce lot et doit être arbitré avec le responsable du
   lot des emprunts. Conséquences assumées en attendant : un épargnant ne voit pas la part
   d'intérêt qu'il reçoit dans son historique, et `interetsRedistribues` du bilan de session
   reste à zéro. **Aucune valeur n'est inventée pour masquer ce manque.**

8. **Structure du journal : relecture conjointe à faire.**
   La fiche demande de définir la structure « avec Alex ». Elle est ici définie, documentée et
   testée, mais la validation conjointe avec le responsable des lots L6/L13 n'a pas encore eu
   lieu. Aucun nom de colonne ne sera changé sans accord écrit.

9. **Frontend : vérification.** Le typage TypeScript a été contrôlé après installation des
   dépendances. La capture d'écran de l'onglet Bilan sur appareil reste à joindre à la
   demande de fusion.

## 8. Rappels de sécurité respectés

- `reset_operational_data.sql` n'a **jamais** été exécuté.
- Aucun test d'écriture financière sur la base réelle : H2 en mémoire uniquement.
- Aucune opération historique fictive n'a été ajoutée pour remplir un écran ou un bilan.
- Aucun secret committé ; aucune clé derrière un préfixe `EXPO_PUBLIC_`.
- URL de base du backend toujours lue depuis la configuration d'environnement existante.
