import type { TransactionItem } from './transaction-item';

export interface Merchant {
	id: string;
	name: string;
	categoryId: string;
	transactions: TransactionItem[];
}

/** Result of attempting to persist a new item (merchant). */
export type AddMerchantResult = { ok: true } | { ok: false; message: string };
