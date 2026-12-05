import { and, eq, sql } from 'drizzle-orm';
import type { Merchant } from '$lib/types/Transactions/merchant';
import { getBookRole } from './books';
import { db } from './db';
import { category, merchant } from './db/schema';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_NAME_LENGTH = 60;

export type MerchantWriteResult =
	| { status: 'ok'; merchant: Merchant }
	| { status: 'invalid'; message: string }
	| { status: 'forbidden'; message: string }
	| { status: 'not_found'; message: string };

export function isMerchantId(value: string): boolean {
	return UUID_PATTERN.test(value);
}

export function validateMerchantName(value: string): string | null {
	const name = value.trim();
	if (!name) return 'Enter an item name.';
	if (name.length > MAX_NAME_LENGTH) {
		return `Item name must be ${MAX_NAME_LENGTH} characters or fewer.`;
	}
	return null;
}

/**
 * Creates an item (merchant) under a category. The category must belong to the
 * given book, and viewers are read-only.
 */
export async function createMerchant(
	bookId: string,
	categoryId: string,
	name: string,
	userId: string
): Promise<MerchantWriteResult> {
	const role = await getBookRole(bookId, userId);
	if (!role) return { status: 'not_found', message: 'Book not found.' };
	if (role === 'viewer') {
		return {
			status: 'forbidden',
			message: 'You do not have permission to add items to this book.'
		};
	}

	if (!isMerchantId(categoryId)) {
		return { status: 'not_found', message: 'Category not found.' };
	}

	const nameError = validateMerchantName(name);
	if (nameError) return { status: 'invalid', message: nameError };

	const [targetCategory] = await db
		.select({ id: category.id })
		.from(category)
		.where(and(eq(category.id, categoryId), eq(category.bookId, bookId)))
		.limit(1);

	if (!targetCategory) return { status: 'not_found', message: 'Category not found.' };

	const [sort] = await db
		.select({ next: sql<string>`coalesce(max(${merchant.sortOrder}), -1) + 1` })
		.from(merchant)
		.where(eq(merchant.categoryId, categoryId));

	const [inserted] = await db
		.insert(merchant)
		.values({
			categoryId,
			name: name.trim(),
			sortOrder: Number(sort?.next ?? 0),
			createdBy: userId,
			updatedBy: userId
		})
		.returning({
			id: merchant.id,
			name: merchant.name,
			categoryId: merchant.categoryId
		});

	return {
		status: 'ok',
		merchant: {
			id: inserted.id,
			name: inserted.name,
			categoryId: inserted.categoryId,
			transactions: []
		}
	};
}
