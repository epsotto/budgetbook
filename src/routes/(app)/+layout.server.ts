import { redirect } from '@sveltejs/kit';
import { listBooksForUser } from '$lib/server/books';
import { getOrCreateUserSetting } from '$lib/server/user-settings';

export const load = async (event) => {
	if (!event.locals.user) {
		throw redirect(302, '/login');
	}

	const [books, settings] = await Promise.all([
		listBooksForUser(event.locals.user.id),
		getOrCreateUserSetting(event.locals.user.id)
	]);

	return {
		user: event.locals.user,
		books,
		appearance: {
			theme: settings.theme,
			density: settings.density
		}
	};
};
