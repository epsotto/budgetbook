import type { Category } from '@/types/Settings/category';
import type { Merchant } from '@/types/Transactions/merchant';
import type { YearAggregate, YearCategoryGroup } from '@/types/Dashboard/year';

const MONTH_COUNT = 12;

function emptyMonths(): number[] {
	return Array.from({ length: MONTH_COUNT }, () => 0);
}

/** Dates are stored as `YYYY-MM-DD`; fall back to a UTC parse only if that shape is missing. */
function monthIndex(date: string): number | null {
	if (date.length >= 7) {
		const month = Number(date.slice(5, 7));
		if (Number.isInteger(month) && month >= 1 && month <= 12) return month - 1;
	}

	const parsed = new Date(`${date}T00:00:00Z`);
	return Number.isNaN(parsed.getTime()) ? null : parsed.getUTCMonth();
}

function belongsToYear(date: string, year: number): boolean {
	if (date.length >= 4) {
		const parsedYear = Number(date.slice(0, 4));
		if (Number.isInteger(parsedYear)) return parsedYear === year;
	}

	const parsed = new Date(`${date}T00:00:00Z`);
	return !Number.isNaN(parsed.getTime()) && parsed.getUTCFullYear() === year;
}

/**
 * Groups a book's categories, items, and year-scoped transactions into monthly
 * totals. Runs in the server load so the year view renders pre-aggregated data,
 * and is reused after client-side transaction mutations to keep the grid current.
 */
export function aggregateYear(
	categories: Category[],
	merchantList: Merchant[],
	year: number
): YearAggregate {
	const monthlyTotals = emptyMonths();
	let total = 0;

	const groups: YearCategoryGroup[] = categories.map((category) => {
		const categoryMonthly = emptyMonths();

		const items = merchantList
			.filter((merchant) => merchant.categoryId === category.id)
			.map((merchant) => {
				const entries = merchant.transactions
					.filter((transaction) => belongsToYear(transaction.date, year))
					.sort((a, b) => a.date.localeCompare(b.date));

				const monthly = emptyMonths();
				for (const entry of entries) {
					const index = monthIndex(entry.date);
					if (index !== null) monthly[index] += Number(entry.amount);
				}

				monthly.forEach((amount, index) => {
					categoryMonthly[index] += amount;
				});

				return { merchant, entries, monthly };
			});

		categoryMonthly.forEach((amount, index) => {
			monthlyTotals[index] += amount;
			total += amount;
		});

		return { category, items, monthly: categoryMonthly };
	});

	return { year, categories: groups, monthlyTotals, total };
}
