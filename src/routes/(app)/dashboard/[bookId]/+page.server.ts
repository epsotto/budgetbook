import { error, redirect } from '@sveltejs/kit';
import { aggregateYear } from '@/dashboard/aggregate-year';
import { bookActions } from '$lib/server/book-actions';
import { getBookDashboardData, getBookForUser, isBookId } from '$lib/server/books';
import type { Actions, PageServerLoad } from './$types';

type DashboardView = 'month' | 'year';

const MIN_YEAR = 1900;
const MAX_YEAR = 2200;

function pad(value: number): string {
	return String(value).padStart(2, '0');
}

function parseInteger(value: string | null): number | null {
	if (value === null || value.trim() === '') return null;
	const parsed = Number(value);
	return Number.isInteger(parsed) ? parsed : null;
}

/** Resolves the period shown by the dashboard from `?view=&year=&month=`. */
function resolvePeriod(url: URL) {
	const now = new Date();
	const view: DashboardView = url.searchParams.get('view') === 'year' ? 'year' : 'month';

	const yearParam = parseInteger(url.searchParams.get('year'));
	const year =
		yearParam !== null && yearParam >= MIN_YEAR && yearParam <= MAX_YEAR
			? yearParam
			: now.getFullYear();

	const monthParam = parseInteger(url.searchParams.get('month'));
	const month =
		monthParam !== null && monthParam >= 1 && monthParam <= 12 ? monthParam : now.getMonth() + 1;

	const from = view === 'year' ? `${year}-01-01` : `${year}-${pad(month)}-01`;
	// `Date.UTC(year, month, 0)` is the last day of the 1-based `month`.
	const to =
		view === 'year'
			? `${year}-12-31`
			: `${year}-${pad(month)}-${pad(new Date(Date.UTC(year, month, 0)).getUTCDate())}`;

	return { view, year, month, from, to };
}

export const load: PageServerLoad = async ({ locals, params, url }) => {
	if (!locals.user) {
		throw redirect(302, '/login');
	}

	if (!isBookId(params.bookId)) {
		throw error(404, 'Book not found');
	}

	const book = await getBookForUser(params.bookId, locals.user.id);
	if (!book) {
		throw error(404, 'Book not found');
	}

	const period = resolvePeriod(url);
	const dashboard = await getBookDashboardData(book.bookId, period);

	// The year grid is pre-aggregated here so the client renders category → item →
	// month totals directly. Month view does not need the extra structure.
	const yearData =
		period.view === 'year'
			? aggregateYear(dashboard.categories, dashboard.merchantList, period.year)
			: null;

	return {
		book,
		period,
		dashboard,
		yearData
	};
};

export const actions: Actions = bookActions;
