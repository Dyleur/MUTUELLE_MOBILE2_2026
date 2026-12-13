# Workflow — de l'opération à l'écran

Responsable : **FOSSO STEPHANE (24p766)** · Lots L16 et L12.
Chaîne demandée par le programme PB-02 §13 : *opération → table → API → écran*.

---

## 1. Principe

```
Demande          Décision                 Validation              Restitution
(en_attente)  →  (SG puis TR)          →  mouvement réel      →  journal, historique, bilans
   │                  │                        │                       │
   └── aucune         └── aucune               └── UNE écriture        └── lecture seule
       écriture           écriture                 au journal
```

La règle qui tient tout l'édifice : **le journal n'est écrit qu'à la validation**. Une demande
en attente ou refusée ne produit aucune écriture, donc elle ne peut apparaître ni dans un
historique ni dans un bilan.

## 2. Chaîne par type d'opération

### Paiement de l'inscription (50 000 FCFA, réglé en une opération)

| Étape | Où | Effet |
|---|---|---|
| Demande | `POST /api/versements/inscription` | ligne `versements` statut `en_attente` — **aucune écriture** |
| Refus | `PUT /api/versements/{id}/refuser` | statut `refuse` — **aucune écriture** |
| Acceptation | `PUT /api/versements/{id}/accepter` | `membres.inscription_payee`, `parametres.caisse_inscriptions`, **1 écriture** `INSCRIPTION` / ENTREE / caisse INSCRIPTION |
| Lecture | `GET /api/operations/membre/{id}` | ligne dans l'historique du membre |
| Agrégat | `GET /api/bilan/exercice/{id}` | comptée dans `totalEntrees` et dans la ligne de nature INSCRIPTION |

### Tranche de solidarité (150 000 FCFA, payable en tranches)

Même chaîne, nature `SOLIDARITE`, caisse SOLIDARITE, `dette_solidarite` décrémentée.

### Dépôt d'épargne

Même chaîne, nature `EPARGNE`, caisse ÉPARGNE, `membres.epargne` et `caisse_epargnes` crédités.

### Emprunt (le membre reçoit 97 %, 3 % retenus)

| Étape | Où | Effet |
|---|---|---|
| Demande | `POST /api/sorties/demande-pret` | ligne `sorties` en attente SG — **aucune écriture** |
| Accord SG | `PUT /api/sorties/{id}/accepter-sg` | passage en attente TR — **aucune écriture** |
| Accord TR | `PUT /api/sorties/{id}/accepter-tr` | décaissement réel : `caisse_epargnes` débitée, `prets` créé, intérêt réparti au prorata |
| Journal | — | **2 écritures** : `PRET` / SORTIE / caisse ÉPARGNE (parente), puis `INTERET` / ENTREE (fille, `operation_parente_id` renseigné, non nominative) |
| Lecture | `GET /api/operations/{id}/ecritures-filles` | la retenue est rattachée à son décaissement, elle n'est pas un mouvement orphelin |

### Remboursement d'un emprunt

`POST /api/remboursements` (en attente TR, aucune écriture) → `PUT .../valider`
→ `caisse_epargnes` créditée, `membres.dette` décrémentée, **1 écriture** `REMBOURSEMENT` / ENTREE.

### Pénalité de retard (15 000 FCFA au-delà de 3 mois)

Application de la pénalité → **1 écriture** `PENALITE` / ENTREE, référence `pret-penalite`.

### Assistance et retrait d'épargne

| Opération | Nature | Sens | Caisse | Déclenchement |
|---|---|---|---|---|
| Assistance versée | `AIDE` | SORTIE | SOLIDARITE | confirmation de remise au membre |
| Retrait d'épargne | `RETRAIT` | SORTIE | EPARGNE | confirmation de remise au membre |

### Agapè (45 000 FCFA par session, caisse Inscription)

Nature `AGAPE` / SORTIE / caisse INSCRIPTION, écriture **non nominative** (`membre_id` nul),
rattachée à la session. Le prélèvement lui-même relève du lot des sessions (L5) ; le journal
est prêt à le recevoir et le bilan de session le restitue déjà.

### Renflouement

Nature `RENFLOUEMENT` / ENTREE / caisse INSCRIPTION. Prévu par le journal, alimenté par le
lot L11 lorsque son calcul de fin d'exercice sera livré — voir la limite n° 2 du README.

## 3. Du journal à l'écran

```
table operations
   │
   ├── OperationRepository ──► JournalOperationService ──► OperationController
   │                                                            │
   │                                                            ├─► GET /api/operations
   │                                                            ├─► GET /api/operations/membre/{id}
   │                                                            └─► GET /api/operations/{id}
   │
   ├── agrégations SQL ──────► BilanService ──────────────► BilanController
   │                              │                             ├─► GET /api/bilan/global
   │                              │                             ├─► GET /api/bilan/exercice/{id}
   │                              │                             └─► GET /api/bilan/session/{id}
   │                              └─► BilanExportService ───────► GET /api/bilan/{portee}/{id}/export
   │
   └── membres + prets ─────► DettesMembreService ────────► GET /api/membres/{id}/dettes
```

Côté frontend B :

| Route | Service | Hook | Écran |
|---|---|---|---|
| `/api/operations/membre/{id}` | `operation.service.ts` → `transaction.service.ts` | `useTransactions` (inchangé) | `MemberHistoryScreen` |
| `/api/membres/{id}/dettes` | `operation.service.ts` | `useDettesMembre` | `MemberHistoryScreen` → carte « Mes dettes » |
| `/api/bilan/*` | `bilan.service.ts` | `useBilan` | `BilanScreen` (onglet « Bilan ») |
| `/api/bilan/{portee}/{id}/export` | `bilan.service.ts` | — | `pdfGenerator.exportBilan` → `expo-print` / `expo-sharing` |

`MemberHistoryScreen` n'a pas été refondu : il consomme toujours la forme `Transaction`
(1 396 lignes conservées), seule l'origine des données a changé. C'est la consigne
« corriger et compléter les parcours sans refonte globale ».

## 4. Rapprochement bilan ↔ journal

La propriété vérifiée par le test `totauxDuBilanEgalentLeJournal` :

```
bilan.totalEntrees == Σ montant des écritures de sens ENTREE sur la portée
bilan.totalSorties == Σ montant des écritures de sens SORTIE sur la portée
bilan.resultat     == totalEntrees − totalSorties
```

Les deux membres de chaque égalité sont lus dans la même table, par deux chemins différents
(agrégation SQL d'un côté, somme des lignes de l'autre). Un écart signalerait une écriture
produite hors du point d'écriture unique.

## 5. Ce qui n'est volontairement pas fait

- **Aucune écriture rétroactive.** Les opérations validées avant ce lot ne sont pas recréées :
  le journal commence à sa mise en service. Fabriquer un historique serait une donnée fictive,
  explicitement interdite par le cadrage.
- **Aucune correction d'écriture.** Les colonnes sont en lecture seule côté JPA ; une erreur se
  compense par une écriture inverse, décision qui appartient au métier.
- **Aucune suppression de table existante.** Les tables `versements`, `sorties`,
  `remboursements` restent la source des demandes et de leur cycle de décision ; le journal
  n'est que la trace des mouvements validés.
