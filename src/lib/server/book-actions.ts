import { fail, redirect } from '@sveltejs/kit';
import type { Actions, RequestEvent } from '@sveltejs/kit';
import {
	createBook,
	deleteBook,
	getBookForUser,
	isBookId,
	listBooksForUser,
	renameBook,
	validateBookName
} from './books';
import { createMerchant } from './merchants';
import {
	createTransaction,
	deleteTransaction,
	parseTransactionForm,
	updateTransaction
} from './transactions';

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

function failWrite(
	action: string,
	result: { status: 'invalid' | 'forbidden' | 'not_found'; message: string }
) {
	const status = result.status === 'forbidden' ? 403 : result.status === 'not_found' ? 404 : 400;
	return fail(status, { action, success: false, message: result.message });
}

export const bookActions: Actions = {
	createItem: async (event) => {
		const user = requireUser(event);
		const formData = await event.request.formData();
		const bookId = getString(formData, 'bookId');
		const categoryId = getString(formData, 'categoryId');
		const name = getString(formData, 'name').trim();

		if (!isBookId(bookId)) {
			return fail(400, { action: 'createItem', success: false, message: 'Invalid budget book.' });
		}

		const result = await createMerchant(bookId, categoryId, name, user.id);

		if (result.status !== 'ok') {
			const status =
				result.status === 'forbidden' ? 403 : result.status === 'not_found' ? 404 : 400;
			return fail(status, {
				action: 'createItem',
				success: false,
				message: result.message
			});
		}

		return { action: 'createItem', success: true, merchant: result.merchant };
	},

	createTransaction: async (event) => {
		const user = requireUser(event);
		const formData = await event.request.formData();
		const bookId = getString(formData, 'bookId');
		const merchantId = getString(formData, 'merchantId');

		if (!isBookId(bookId)) {
			return fail(400, {
				action: 'createTransaction',
				success: false,
				message: 'Invalid budget book.'
			});
		}

		const { input, error } = parseTransactionForm(formData);
		if (!input) {
			return fail(400, { action: 'createTransaction', success: false, message: error });
		}

		const result = await createTransaction(bookId, merchantId, input, user.id);
		if (result.status !== 'ok') return failWrite('createTransaction', result);

		return { action: 'createTransaction', success: true, transaction: result.transaction };
	},

	updateTransaction: async (event) => {
		const user = requireUser(event);
		const formData = await event.request.formData();
		const bookId = getString(formData, 'bookId');
		const merchantId = getString(formData, 'merchantId');
		const transactionId = getString(formData, 'transactionId');

		if (!isBookId(bookId)) {
			return fail(400, {
				action: 'updateTransaction',
				success: false,
				message: 'Invalid budget book.'
			});
		}

		const { input, error } = parseTransactionForm(formData);
		if (!input) {
			return fail(400, { action: 'updateTransaction', success: false, message: error });
		}

		const result = await updateTransaction(bookId, merchantId, transactionId, input, user.id);
		if (result.status !== 'ok') return failWrite('updateTransaction', result);

		return { action: 'updateTransaction', success: true, transaction: result.transaction };
	},

	deleteTransaction: async (event) => {
		const user = requireUser(event);
		const formData = await event.request.formData();
		const bookId = getString(formData, 'bookId');
		const merchantId = getString(formData, 'merchantId');
		const transactionId = getString(formData, 'transactionId');

		if (!isBookId(bookId)) {
			return fail(400, {
				action: 'deleteTransaction',
				success: false,
				message: 'Invalid budget book.'
			});
		}

		const result = await deleteTransaction(bookId, merchantId, transactionId, user.id);
		if (result.status !== 'ok') return failWrite('deleteTransaction', result);

		return { action: 'deleteTransaction', success: true, transactionId };
	},

	createBook: async (event) => {
		const user = requireUser(event);
		const formData = await event.request.formData();
		const name = getString(formData, 'name').trim();
		const validationError = validateBookName(name);

		if (validationError) {
			return fail(400, { action: 'createBook', success: false, message: validationError, name });
		}

		const book = await createBook(name, user.id);

		return {
			action: 'createBook',
			success: true,
			bookId: book.bookId,
			name: book.name
		};
	},

	renameBook: async (event) => {
		const user = requireUser(event);
		const formData = await event.request.formData();
		const bookId = getString(formData, 'bookId');
		const name = getString(formData, 'name').trim();
		const validationError = validateBookName(name);

		if (!isBookId(bookId)) {
			return fail(400, {
				action: 'renameBook',
				success: false,
				message: 'Invalid book id.',
				bookId
			});
		}

		if (validationError) {
			return fail(400, {
				action: 'renameBook',
				success: false,
				message: validationError,
				bookId,
				name
			});
		}

		const result = await renameBook(bookId, name, user.id);
		if (result === 'not_found') {
			return fail(404, {
				action: 'renameBook',
				success: false,
				message: 'Book not found.',
				bookId
			});
		}
		if (result === 'forbidden') {
			return fail(403, {
				action: 'renameBook',
				success: false,
				message: 'You do not have permission to rename this book.',
				bookId
			});
		}

		return { action: 'renameBook', success: true, bookId, name };
	},

	deleteBook: async (event) => {
		const user = requireUser(event);
		const formData = await event.request.formData();
		const bookId = getString(formData, 'bookId');

		if (!isBookId(bookId)) {
			return fail(400, {
				action: 'deleteBook',
				success: false,
				message: 'Invalid book id.',
				bookId
			});
		}

		const currentBook = await getBookForUser(bookId, user.id);
		const result = await deleteBook(bookId, user.id);
		if (result === 'not_found') {
			return fail(404, {
				action: 'deleteBook',
				success: false,
				message: 'Book not found.',
				bookId
			});
		}
		if (result === 'forbidden') {
			return fail(403, {
				action: 'deleteBook',
				success: false,
				message: 'Only the book owner can delete this book.',
				bookId
			});
		}

		let nextBookId: string | null = null;
		if (currentBook) {
			const remaining = await listBooksForUser(user.id);
			nextBookId = remaining[0]?.bookId ?? null;
		}

		return {
			action: 'deleteBook',
			success: true,
			deletedBookId: bookId,
			nextBookId
		};
	}
};
