import { and, eq } from 'drizzle-orm';
import type { TransactionDraft, TransactionItem } from '$lib/types/Transactions/transaction-item';
import { getBookRole } from './books';
import { db } from './db';
import { budgetTransaction, category, merchant } from './db/schema';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MAX_DESCRIPTION_LENGTH = 200;
const MAX_AMOUNT = 10_000_000;

export type TransactionWriteResult =
	| { status: 'ok'; transaction: TransactionItem }
	| { status: 'invalid'; message: string }
	| { status: 'forbidden'; message: string }
	| { status: 'not_found'; message: string };

export type TransactionDeleteResult =
	| { status: 'ok' }
	| { status: 'invalid'; message: string }
	| { status: 'forbidden'; message: string }
	| { status: 'not_found'; message: string };

export interface ParsedTransactionForm {
	input: TransactionDraft | null;
	error: string | null;
}

function getString(formData: FormData, key: string): string {
	const value = formData.get(key);
	return typeof value === 'string' ? value : '';
}

export function isTransactionId(value: string): boolean {
	return UUID_PATTERN.test(value);
}

export function parseTransactionForm(formData: FormData): ParsedTransactionForm {
	const description = getString(formData, 'description').trim();
	if (!description) {
		return { input: null, error: 'Enter a description for this transaction.' };
	}
	if (description.length > MAX_DESCRIPTION_LENGTH) {
		return {
			input: null,
			error: `Description must be ${MAX_DESCRIPTION_LENGTH} characters or fewer.`
		};
	}

	const rawAmount = Number(getString(formData, 'amount'));
	if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
		return { input: null, error: 'Enter an amount greater than $0.00.' };
	}
	if (rawAmount > MAX_AMOUNT) {
		return { input: null, error: `Amount must be $${MAX_AMOUNT.toLocaleString()} or less.` };
	}

	const date = getString(formData, 'date').trim();
	if (!DATE_PATTERN.test(date) || Number.isNaN(new Date(`${date}T00:00:00Z`).getTime())) {
		return { input: null, error: 'Choose a valid date.' };
	}

	return {
		input: {
			description,
			amount: Math.round((rawAmount + Number.EPSILON) * 100) / 100,
			date
		},
		error: null
	};
}

async function authorizeWrite(
	bookId: string,
	userId: string
): Promise<Exclude<TransactionDeleteResult, { status: 'ok' }> | null> {
	const role = await getBookRole(bookId, userId);
	if (!role) return { status: 'not_found', message: 'Book not found.' };
	if (role === 'viewer') {
		return {
			status: 'forbidden',
			message: 'You do not have permission to change transactions in this book.'
		};
	}
	return null;
}

async function merchantBelongsToBook(bookId: string, merchantId: string): Promise<boolean> {
	if (!UUID_PATTERN.test(merchantId)) return false;

	const [row] = await db
		.select({ id: merchant.id })
		.from(merchant)
		.innerJoin(category, eq(merchant.categoryId, category.id))
		.where(and(eq(merchant.id, merchantId), eq(category.bookId, bookId)))
		.limit(1);

	return Boolean(row);
}

function toTransactionItem(row: {
	id: string;
	amount: string;
	transactionDate: string;
	note: string | null;
}): TransactionItem {
	return {
		transactionId: row.id,
		date: row.transactionDate,
		amount: Number.parseFloat(row.amount),
		description: row.note ?? ''
	};
}

export async function createTransaction(
	bookId: string,
	merchantId: string,
	input: TransactionDraft,
	userId: string
): Promise<TransactionWriteResult> {
	const denied = await authorizeWrite(bookId, userId);
	if (denied) return denied;

	if (!(await merchantBelongsToBook(bookId, merchantId))) {
		return { status: 'not_found', message: 'Item not found.' };
	}

	const [row] = await db
		.insert(budgetTransaction)
		.values({
			itemId: merchantId,
			amount: input.amount.toFixed(2),
			transactionDate: input.date,
			note: input.description,
			createdBy: userId,
			updatedBy: userId,
			updatedAt: new Date()
		})
		.returning({
			id: budgetTransaction.id,
			amount: budgetTransaction.amount,
			transactionDate: budgetTransaction.transactionDate,
			note: budgetTransaction.note
		});

	return { status: 'ok', transaction: toTransactionItem(row) };
}

export async function updateTransaction(
	bookId: string,
	merchantId: string,
	transactionId: string,
	input: TransactionDraft,
	userId: string
): Promise<TransactionWriteResult> {
	const denied = await authorizeWrite(bookId, userId);
	if (denied) return denied;

	if (!isTransactionId(transactionId) || !(await merchantBelongsToBook(bookId, merchantId))) {
		return { status: 'not_found', message: 'Transaction not found.' };
	}

	const [row] = await db
		.update(budgetTransaction)
		.set({
			amount: input.amount.toFixed(2),
			transactionDate: input.date,
			note: input.description,
			updatedBy: userId,
			updatedAt: new Date()
		})
		.where(and(eq(budgetTransaction.id, transactionId), eq(budgetTransaction.itemId, merchantId)))
		.returning({
			id: budgetTransaction.id,
			amount: budgetTransaction.amount,
			transactionDate: budgetTransaction.transactionDate,
			note: budgetTransaction.note
		});

	if (!row) return { status: 'not_found', message: 'Transaction not found.' };

	return { status: 'ok', transaction: toTransactionItem(row) };
}

export async function deleteTransaction(
	bookId: string,
	merchantId: string,
	transactionId: string,
	userId: string
): Promise<TransactionDeleteResult> {
	const denied = await authorizeWrite(bookId, userId);
	if (denied) return denied;

	if (!isTransactionId(transactionId) || !(await merchantBelongsToBook(bookId, merchantId))) {
		return { status: 'not_found', message: 'Transaction not found.' };
	}

	const deleted = await db
		.delete(budgetTransaction)
		.where(and(eq(budgetTransaction.id, transactionId), eq(budgetTransaction.itemId, merchantId)))
		.returning({ id: budgetTransaction.id });

	if (deleted.length === 0) {
		return { status: 'not_found', message: 'Transaction not found.' };
	}

	return { status: 'ok' };
}
