import { relations } from 'drizzle-orm';
import {
	boolean,
	date,
	decimal,
	index,
	integer,
	pgEnum,
	pgTable,
	primaryKey,
	smallint,
	text,
	timestamp,
	uuid
} from 'drizzle-orm/pg-core';
import { user } from './auth.schema';

export const bookRoleEnum = pgEnum('book_role', ['owner', 'editor', 'viewer']);

/**
 * Palette keys shared with the Category Library UI. Keep in sync with
 * `CATEGORY_COLOR_KEYS` in `src/lib/types/Settings/category.ts` — drizzle-kit
 * cannot resolve the `$lib` alias, so the values are duplicated here.
 */
export const categoryColorEnum = pgEnum('category_color', [
	'blue',
	'orange',
	'green',
	'yellow',
	'violet',
	'rose',
	'teal',
	'slate'
]);

export const settingThemeEnum = pgEnum('setting_theme', ['light', 'dark', 'system']);
export const settingDensityEnum = pgEnum('setting_density', ['comfortable', 'compact']);
export const settingDigestFrequencyEnum = pgEnum('setting_digest_frequency', [
	'off',
	'daily',
	'weekly'
]);

export const budgetBook = pgTable('budget_book', {
	id: uuid('id').primaryKey().defaultRandom(),
	name: text('name').notNull(),
	isArchived: boolean('is_archived').notNull().default(false),
	// 1-28 keeps the budget period valid in every month without month-end rules.
	budgetPeriodStartDay: smallint('budget_period_start_day').notNull().default(1),
	carryOverEnabled: boolean('carry_over_enabled').notNull().default(false),
	startingBalance: decimal('starting_balance', { precision: 12, scale: 2 }).notNull().default('0.00'),
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
	createdBy: uuid('created_by').references(() => user.id, { onDelete: 'set null' }),
	updatedAt: timestamp('updated_at', { withTimezone: true }).$onUpdate(() => new Date()),
	updatedBy: uuid('updated_by').references(() => user.id, { onDelete: 'set null' })
});

export const budgetBookMember = pgTable(
	'budget_book_member',
	{
		bookId: uuid('book_id')
			.notNull()
			.references(() => budgetBook.id, { onDelete: 'cascade' }),
		userId: uuid('user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		role: bookRoleEnum('role').notNull()
	},
	(table) => [
		primaryKey({ columns: [table.bookId, table.userId] }),
		index('budget_book_member_user_id_idx').on(table.userId)
	]
);

export const category = pgTable(
	'category',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		bookId: uuid('book_id')
			.notNull()
			.references(() => budgetBook.id, { onDelete: 'cascade' }),
		name: text('name').notNull(),
		description: text('description'),
		icon: text('icon'),
		color: categoryColorEnum('color').notNull().default('blue'),
		budgetAmount: decimal('budget_amount', { precision: 12, scale: 2 }).notNull(),
		isArchived: boolean('is_archived').notNull().default(false),
		sortOrder: integer('sort_order').notNull(),
		createdBy: uuid('created_by').references(() => user.id, { onDelete: 'set null' }),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
		updatedBy: uuid('updated_by').references(() => user.id, { onDelete: 'set null' }),
		updatedAt: timestamp('updated_at', { withTimezone: true }).$onUpdate(() => new Date())
	},
	(table) => [
		index('category_book_id_idx').on(table.bookId),
		index('category_created_by_idx').on(table.createdBy)
	]
);

export const merchant = pgTable(
	'merchant',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		categoryId: uuid('category_id')
			.notNull()
			.references(() => category.id, { onDelete: 'cascade' }),
		name: text('name').notNull(),
		sortOrder: integer('sort_order').notNull(),
		createdBy: uuid('created_by').references(() => user.id, { onDelete: 'set null' }),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
		updatedBy: uuid('updated_by').references(() => user.id, { onDelete: 'set null' }),
		updatedAt: timestamp('updated_at', { withTimezone: true }).$onUpdate(() => new Date())
	},
	(table) => [
		index('merchant_category_id_idx').on(table.categoryId),
		index('merchant_created_by_idx').on(table.createdBy)
	]
);

export const budgetTransaction = pgTable(
	'budget_transaction',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		itemId: uuid('item_id')
			.notNull()
			.references(() => merchant.id, { onDelete: 'cascade' }),
		amount: decimal('amount', { precision: 12, scale: 2 }).notNull(),
		transactionDate: date('transaction_date').notNull(),
		note: text('note'),
		createdBy: uuid('created_by').references(() => user.id, { onDelete: 'set null' }),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
		updatedBy: uuid('updated_by').references(() => user.id, { onDelete: 'set null' }),
		updatedAt: timestamp('updated_at', { withTimezone: true }).$onUpdate(() => new Date())
	},
	(table) => [
		index('budget_transaction_item_id_idx').on(table.itemId),
		index('budget_transaction_date_idx').on(table.transactionDate),
		index('budget_transaction_created_by_idx').on(table.createdBy)
	]
);

/**
 * One settings row per user. The row is created with defaults on first Settings
 * visit; `updatedAt` is bumped on every change.
 */
export const userSetting = pgTable('user_setting', {
	userId: uuid('user_id')
		.primaryKey()
		.references(() => user.id, { onDelete: 'cascade' }),
	currency: text('currency').notNull().default('USD'),
	locale: text('locale').notNull().default('en-US'),
	timeZone: text('time_zone').notNull().default('UTC'),
	dateFormat: text('date_format').notNull().default('YYYY-MM-DD'),
	timeFormat: text('time_format').notNull().default('24h'),
	numberFormat: text('number_format').notNull().default('1,234.56'),
	weekStart: smallint('week_start').notNull().default(1),
	theme: settingThemeEnum('theme').notNull().default('system'),
	density: settingDensityEnum('density').notNull().default('comfortable'),
	emailNotifications: boolean('email_notifications').notNull().default(true),
	digestFrequency: settingDigestFrequencyEnum('digest_frequency').notNull().default('weekly'),
	notifyOverBudget: boolean('notify_over_budget').notNull().default(true),
	notifyAtPercent: smallint('notify_at_percent').notNull().default(80),
	updatedAt: timestamp('updated_at', { withTimezone: true })
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date())
});

export const budgetBookRelations = relations(budgetBook, ({ one, many }) => ({
	creator: one(user, {
		fields: [budgetBook.createdBy],
		references: [user.id],
		relationName: 'budgetBookCreator'
	}),
	updater: one(user, {
		fields: [budgetBook.updatedBy],
		references: [user.id],
		relationName: 'budgetBookUpdater'
	}),
	members: many(budgetBookMember),
	categories: many(category)
}));

export const budgetBookMemberRelations = relations(budgetBookMember, ({ one }) => ({
	book: one(budgetBook, {
		fields: [budgetBookMember.bookId],
		references: [budgetBook.id]
	}),
	user: one(user, {
		fields: [budgetBookMember.userId],
		references: [user.id]
	})
}));

export const categoryRelations = relations(category, ({ one, many }) => ({
	book: one(budgetBook, {
		fields: [category.bookId],
		references: [budgetBook.id]
	}),
	creator: one(user, {
		fields: [category.createdBy],
		references: [user.id],
		relationName: 'categoryCreator'
	}),
	updater: one(user, {
		fields: [category.updatedBy],
		references: [user.id],
		relationName: 'categoryUpdater'
	}),
	merchants: many(merchant)
}));

export const merchantRelations = relations(merchant, ({ one, many }) => ({
	category: one(category, {
		fields: [merchant.categoryId],
		references: [category.id]
	}),
	creator: one(user, {
		fields: [merchant.createdBy],
		references: [user.id],
		relationName: 'merchantCreator'
	}),
	updater: one(user, {
		fields: [merchant.updatedBy],
		references: [user.id],
		relationName: 'merchantUpdater'
	}),
	transactions: many(budgetTransaction)
}));

export const budgetTransactionRelations = relations(budgetTransaction, ({ one }) => ({
	merchant: one(merchant, {
		fields: [budgetTransaction.itemId],
		references: [merchant.id]
	}),
	creator: one(user, {
		fields: [budgetTransaction.createdBy],
		references: [user.id],
		relationName: 'budgetTransactionCreator'
	}),
	updater: one(user, {
		fields: [budgetTransaction.updatedBy],
		references: [user.id],
		relationName: 'budgetTransactionUpdater'
	})
}));

export const userSettingRelations = relations(userSetting, ({ one }) => ({
	user: one(user, {
		fields: [userSetting.userId],
		references: [user.id]
	})
}));

export * from './auth.schema';
