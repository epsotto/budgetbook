import type { Category } from '../Settings/category';
import type { Merchant } from '../Transactions/merchant';
import type { TransactionItem } from '../Transactions/transaction-item';

/** One item's (merchant's) totals for a year, with one entry per calendar month. */
export interface YearItemGroup {
	merchant: Merchant;
	/** Transactions inside the selected year, sorted by date. */
	entries: TransactionItem[];
	/** Total spend per month, index 0 = January. */
	monthly: number[];
}

/** A category's yearly totals plus the totals of each item underneath it. */
export interface YearCategoryGroup {
	category: Category;
	items: YearItemGroup[];
	/** Sum of the category's items per month. */
	monthly: number[];
}

/** Pre-aggregated category → item → month data for the year view. */
export interface YearAggregate {
	year: number;
	categories: YearCategoryGroup[];
	/** Sum of every category per month. */
	monthlyTotals: number[];
	/** Sum of every category across the year. */
	total: number;
}
