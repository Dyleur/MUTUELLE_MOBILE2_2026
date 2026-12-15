// Enhanced Transaction types for the transaction service

export type TransactionType = 'INSCRIPTION' | 'EPARGNE' | 'SOLIDARITE' | 'EMPRUNT' | 'REMBOURSEMENT' | 'REMBOURSSEMENT' | 'RENFOULEMENT' | 'INTERET' | 'ASSISTANCE' | 'AGAPE' | 'RETRAIT' | 'PENALITE';
export type TransactionDirection = 'CREDIT' | 'DEBIT';

export interface TransactionMemberInfo {
    id: string;
    numero_membre: string;
    nom_complet: string;
    email: string;
    statut: string;
}

export interface Transaction {
    id: string | number;
    amount: number;
    transactionType: TransactionType;
    transactionDirection: TransactionDirection;
    accountMemberId: string | number;
    memberFullName: string;
    sessionId: string | number | null;
    createdAt: string;
    updatedAt: string;

    // Optional legacy aliases/mapped fields
    type?: TransactionType;
    montant?: number;
    date?: string;
    description?: string;
    statut?: string; // status of the transaction (if applicable, though not in DTO)

    // Assistance specific (potential fields from API)
    typeAssistanceName?: string;
    assistanceType?: string;
    motif?: string;
    name?: string;
}
