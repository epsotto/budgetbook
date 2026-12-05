import { and, asc, eq, sql } from 'drizzle-orm';
import { categoryColorValue } from '$lib/settings/category-colors';
import {
	CATEGORY_COLOR_KEYS,
	type CategoryColorKey,
	type CategoryDraft,
	type CategoryLibraryItem
} from '$lib/types/Settings/category';
import { getBookRole } from './books';
import { db } from './db';
import { category } from './db/schema';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_NAME_LENGTH = 60;
const MAX_DESCRIPTION_LENGTH = 500;
const MAX_BUDGET = 10_000_000;
const DEFAULT_ICON = 'shopping-cart';
const ICON_PATTERN = /^[a-z0-9-]{1,40}$/;

export type CategoryWriteResult =
	| { status: 'ok' }
	| { status: 'invalid'; message: string }
	| { status: 'forbidden'; message: string }
	| { status: 'not_found'; message: string };

export interface ParsedCategoryForm {
	input: CategoryDraft | null;
	error: string | null;
}

function getString(formData: FormData, key: string): string {
	const value = formData.get(key);
	return typeof value === 'string' ? value : '';
}

export function isCategoryId(value: string): boolean {
	return UUID_PATTERN.test(value);
}

export function parseCategoryForm(formData: FormData): ParsedCategoryForm {
	const name = getString(formData, 'name').trim();
	if (!name) return { input: null, error: 'Enter a category name.' };
	if (name.length > MAX_NAME_LENGTH) {
		return { input: null, error: `Category name must be ${MAX_NAME_LENGTH} characters or fewer.` };
	}

	const description = getString(formData, 'description').trim();
	if (description.length > MAX_DESCRIPTION_LENGTH) {
		return {
			input: null,
			error: `Description must be ${MAX_DESCRIPTION_LENGTH} characters or fewer.`
		};
	}

	const icon = getString(formData, 'icon').trim() || DEFAULT_ICON;
	if (!ICON_PATTERN.test(icon)) {
		return { input: null, error: 'Choose a valid icon.' };
	}

	const color = getString(formData, 'color').trim() || 'blue';
	if (!(CATEGORY_COLOR_KEYS as readonly string[]).includes(color)) {
		return { input: null, error: 'Choose a valid colour.' };
	}

	const rawBudget = Number.parseFloat(getString(formData, 'budget'));
	if (!Number.isFinite(rawBudget) || rawBudget <= 0) {
		return { input: null, error: 'Enter a monthly cap greater than $0.00.' };
	}
	if (rawBudget > MAX_BUDGET) {
		return { input: null, error: `Monthly cap must be $${MAX_BUDGET.toLocaleString()} or less.` };
	}

	return {
		input: {
			name,
			description,
			icon,
			color: color as CategoryColorKey,
			budget: Math.round((rawBudget + Number.EPSILON) * 100) / 100
		},
		error: null
	};
}

async function authorizeWrite(bookId: string, userId: string): Promise<CategoryWriteResult | null> {
	const role = await getBookRole(bookId, userId);
	if (!role) return { status: 'not_found', message: 'Book not found.' };
	if (role === 'viewer') {
		return {
			status: 'forbidden',
			message: 'You do not have permission to change categories in this book.'
		};
	}
	return null;
}

/** Loads every category (including archived) for the Category Library. */
export async function listCategoryLibrary(bookId: string): Promise<CategoryLibraryItem[]> {
	const rows = await db
		.select({
			id: category.id,
			name: category.name,
			description: category.description,
			icon: category.icon,
			color: category.color,
			budgetAmount: category.budgetAmount,
			isArchived: category.isArchived
		})
		.from(category)
		.where(eq(category.bookId, bookId))
		.orderBy(asc(category.sortOrder), asc(category.name));

	return rows.map((row) => ({
		id: row.id,
		name: row.name,
		description: row.description ?? '',
		icon: row.icon ?? DEFAULT_ICON,
		color: row.color,
		iconColor: categoryColorValue(row.color),
		budget: Number.parseFloat(row.budgetAmount),
		isArchived: row.isArchived
	}));
}

export async function createCategory(
	bookId: string,
	input: CategoryDraft,
	userId: string
): Promise<CategoryWriteResult> {
	const denied = await authorizeWrite(bookId, userId);
	if (denied) return denied;

	const [sort] = await db
		.select({ next: sql<string>`coalesce(max(${category.sortOrder}), -1) + 1` })
		.from(category)
		.where(eq(category.bookId, bookId));

	await db.insert(category).values({
		bookId,
		name: input.name,
		description: input.description || null,
		icon: input.icon,
		color: input.color,
		budgetAmount: input.budget.toFixed(2),
		sortOrder: Number(sort?.next ?? 0),
		createdBy: userId,
		updatedBy: userId
	});

	return { status: 'ok' };
}

export async function updateCategory(
	bookId: string,
	categoryId: string,
	input: CategoryDraft,
	userId: string
): Promise<CategoryWriteResult> {
	const denied = await authorizeWrite(bookId, userId);
	if (denied) return denied;
	if (!isCategoryId(categoryId)) return { status: 'not_found', message: 'Category not found.' };

	const updated = await db
		.update(category)
		.set({
			name: input.name,
			description: input.description || null,
			icon: input.icon,
			color: input.color,
			budgetAmount: input.budget.toFixed(2),
			updatedBy: userId,
			updatedAt: new Date()
		})
		.where(and(eq(category.id, categoryId), eq(category.bookId, bookId)))
		.returning({ id: category.id });

	if (updated.length === 0) return { status: 'not_found', message: 'Category not found.' };
	return { status: 'ok' };
}

export async function setCategoryArchived(
	bookId: string,
	categoryId: string,
	isArchived: boolean,
	userId: string
): Promise<CategoryWriteResult> {
	const denied = await authorizeWrite(bookId, userId);
	if (denied) return denied;
	if (!isCategoryId(categoryId)) return { status: 'not_found', message: 'Category not found.' };

	const updated = await db
		.update(category)
		.set({ isArchived, updatedBy: userId, updatedAt: new Date() })
		.where(and(eq(category.id, categoryId), eq(category.bookId, bookId)))
		.returning({ id: category.id });

	if (updated.length === 0) return { status: 'not_found', message: 'Category not found.' };
	return { status: 'ok' };
}

export async function deleteCategory(
	bookId: string,
	categoryId: string,
	userId: string
): Promise<CategoryWriteResult> {
	const denied = await authorizeWrite(bookId, userId);
	if (denied) return denied;
	if (!isCategoryId(categoryId)) return { status: 'not_found', message: 'Category not found.' };

	const deleted = await db
		.delete(category)
		.where(and(eq(category.id, categoryId), eq(category.bookId, bookId)))
		.returning({ id: category.id });

	if (deleted.length === 0) return { status: 'not_found', message: 'Category not found.' };
	return { status: 'ok' };
}
