export interface TransactionItem {
	transactionId: string;
	date: string;
	amount: number;
	description: string;
}

/** Fields the user can edit on a transaction. */
export type TransactionDraft = Pick<TransactionItem, 'date' | 'amount' | 'description'>;

/** Result of persisting an add/update request. */
export type TransactionMutationResult =
	| { ok: true; transaction: TransactionItem }
	| { ok: false; message: string };

/** Result of persisting a delete request. */
export type TransactionDeleteResult = { ok: true } | { ok: false; message: string };
