import { fail, redirect } from '@sveltejs/kit';
import type { Actions, RequestEvent } from '@sveltejs/kit';
import {
	createCategory,
	deleteCategory,
	isCategoryId,
	listCategoryLibrary,
	parseCategoryForm,
	setCategoryArchived,
	updateCategory,
	type CategoryWriteResult
} from '$lib/server/categories';
import { isBookId } from '$lib/server/books';
import type { PageServerLoad } from './$types';

function requireUser(event: RequestEvent) {
	if (!event.locals.user) {
		throw redirect(302, '/login');
	}
	return event.locals.user;
}

function getString(formData: FormData, key: string): string {
	const value = formData.get(key);
	return typeof value === 'string' ? value : '';
}

function failResult(action: string, result: Exclude<CategoryWriteResult, { status: 'ok' }>) {
	const status = result.status === 'forbidden' ? 403 : result.status === 'not_found' ? 404 : 400;
	return fail(status, { action, success: false, message: result.message });
}

function invalidBook(action: string) {
	return fail(400, { action, success: false, message: 'Invalid budget book.' });
}

export const load: PageServerLoad = async ({ locals, url, parent }) => {
	if (!locals.user) {
		throw redirect(302, '/login');
	}

	const { books } = await parent();
	const requestedBookId = url.searchParams.get('book');
	const selectedBookId =
		requestedBookId && isBookId(requestedBookId)
			? (books.find((book) => book.bookId === requestedBookId)?.bookId ?? null)
			: (books[0]?.bookId ?? null);

	const categories = selectedBookId ? await listCategoryLibrary(selectedBookId) : [];

	return {
		selectedBookId,
		categories
	};
};

export const actions: Actions = {
	createCategory: async (event) => {
		const user = requireUser(event);
		const formData = await event.request.formData();
		const bookId = getString(formData, 'bookId');

		if (!isBookId(bookId)) return invalidBook('createCategory');

		const { input, error } = parseCategoryForm(formData);
		if (!input) {
			return fail(400, { action: 'createCategory', success: false, message: error });
		}

		const result = await createCategory(bookId, input, user.id);
		if (result.status !== 'ok') return failResult('createCategory', result);

		return { action: 'createCategory', success: true };
	},

	updateCategory: async (event) => {
		const user = requireUser(event);
		const formData = await event.request.formData();
		const bookId = getString(formData, 'bookId');
		const categoryId = getString(formData, 'categoryId');

		if (!isBookId(bookId)) return invalidBook('updateCategory');
		if (!isCategoryId(categoryId)) {
			return fail(404, {
				action: 'updateCategory',
				success: false,
				message: 'Category not found.'
			});
		}

		const { input, error } = parseCategoryForm(formData);
		if (!input) {
			return fail(400, { action: 'updateCategory', success: false, message: error });
		}

		const result = await updateCategory(bookId, categoryId, input, user.id);
		if (result.status !== 'ok') return failResult('updateCategory', result);

		return { action: 'updateCategory', success: true };
	},

	archiveCategory: async (event) => {
		const user = requireUser(event);
		const formData = await event.request.formData();
		const bookId = getString(formData, 'bookId');
		const categoryId = getString(formData, 'categoryId');

		if (!isBookId(bookId)) return invalidBook('archiveCategory');

		const result = await setCategoryArchived(bookId, categoryId, true, user.id);
		if (result.status !== 'ok') return failResult('archiveCategory', result);

		return { action: 'archiveCategory', success: true };
	},

	restoreCategory: async (event) => {
		const user = requireUser(event);
		const formData = await event.request.formData();
		const bookId = getString(formData, 'bookId');
		const categoryId = getString(formData, 'categoryId');

		if (!isBookId(bookId)) return invalidBook('restoreCategory');

		const result = await setCategoryArchived(bookId, categoryId, false, user.id);
		if (result.status !== 'ok') return failResult('restoreCategory', result);

		return { action: 'restoreCategory', success: true };
	},

	deleteCategory: async (event) => {
		const user = requireUser(event);
		const formData = await event.request.formData();
		const bookId = getString(formData, 'bookId');
		const categoryId = getString(formData, 'categoryId');

		if (!isBookId(bookId)) return invalidBook('deleteCategory');

		const result = await deleteCategory(bookId, categoryId, user.id);
		if (result.status !== 'ok') return failResult('deleteCategory', result);

		return { action: 'deleteCategory', success: true };
	}
};
