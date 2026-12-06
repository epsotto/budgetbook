import { redirect } from '@sveltejs/kit';
import { listBooksForUser } from '$lib/server/books';
import { getOrCreateUserSetting } from '$lib/server/user-settings';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals }) => {
	if (!locals.user) {
		throw redirect(302, '/login');
	}

	const [books, userSetting] = await Promise.all([
		listBooksForUser(locals.user.id),
		getOrCreateUserSetting(locals.user.id)
	]);

	return {
		user: locals.user,
		books,
		userSetting
	};
};
