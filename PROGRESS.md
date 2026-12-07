# BudgetBook — Progress

> Last updated: **2026-12-07** (merchant registry / `merchant_month` redesign queued). Task-level detail lives in [TASKS.md](TASKS.md). Product/architecture reference: [PLANNING.md](PLANNING.md).

## TL;DR

- **Books, categories, merchants, and transactions are persisted.** The sidebar, `/dashboard/[bookId]`, the transaction drawer, and the Settings Category Library all read from Postgres and write through form actions.
- **Transaction writes now hit the database.** Add/edit/delete go through `createTransaction` / `updateTransaction` / `deleteTransaction`; IDs come from Postgres and the drawer reconciles the server rows into local state.
- **Dashboard periods are URL-driven.** `?view=&year=&month=` selects the month/year, and `budget_transaction` is filtered to that range, so month-view sums finally match the monthly budget.
- **Server layer now covers**: login/signup, book create/rename/delete, merchant create, transaction create/update/delete, and category create/update/archive/restore/delete.
- **First-run guidance is in place.** A newly created book lands on an empty month view with a "Set up categories" CTA that opens `/settings/categories?book=<id>`.
- **Book budget rules were dropped.** They were not part of the spec and were not wired into any dashboard behavior, so the UI/schema/server code was removed.
- **Queued schema redesign (not yet implemented):** `merchant` becomes a global, case-insensitive autofill registry; a new `merchant_month` table owns per-month assignments; `budget_transaction` points at `merchant_month`; every app table moves to `isActive` soft deletes; permanent category delete is removed.
- **Next critical path**: the merchant registry / `merchant_month` schema redesign, then the Profile tab.

## Milestone status

| #   | Milestone                 | Status                   | Notes                                                                                                                                                                                                                                                                                                           |
| --- | ------------------------- | ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0   | Environment & Better Auth | ✅ Complete              | `.env`, generated auth schema, DB push, session guard all working. Optional Google OAuth not configured.                                                                                                                                                                                                        |
| 1   | Database schema           | 🟡 Redesign queued       | All original app tables exist; `category` has `description`, `color` (enum), and `is_archived`. Queued: global `merchant` registry, `merchant_month`, `merchantMonthId`, and `isActive` soft deletes.                                                                                                           |
| 2   | Route & layout shell      | ✅ Complete              | `(landing)` + `(app)` groups with a session guard.                                                                                                                                                                                                                                                              |
| 3   | Sidebar                   | ✅ Complete              | Book list is DB-backed with create/rename/delete actions and keyboard navigation. "Shared with me" is still hardcoded.                                                                                                                                                                                          |
| 4   | Month dashboard           | 🟡 Share deferred        | `/dashboard/[bookId]` validates membership, loads the selected month (`?year=&month=`), and links to category setup when empty. Merchant and transaction writes persist. "Share" has no modal yet (Milestone 10). Queued: `merchant_month` per-month assignments, remove/restore, and registry-backed add flow. |
| 5   | Transaction drawer        | ✅ Complete              | Add, edit, and delete persist through `createTransaction` / `updateTransaction` / `deleteTransaction`; the drawer reconciles server rows and IDs are DB-generated.                                                                                                                                              |
| 6   | Year view                 | ✅ Complete              | 12-month grid + CSV export. Year load is filtered to `?year=` and pre-aggregates category → item → month totals server-side. "Add Category" links to Settings; "Add Item" persists via `createItem`. Queued: explicit month picker on "+ Add Item" and grouping per-merchant assignments across months.         |
| 7   | Settings page             | 🟡 Category Library live | Rail, nested routes, redirects, sidebar suppression in place. Category Library, Notifications, and Localisation are persisted. Profile is still a placeholder. Queued: replace `isArchived` with `isActive` and remove permanent category delete.                                                               |
| 8   | Login polish              | 🟡 Partial               | Styled centered card. Missing: logo/wordmark, Google toggle, redirect-to-last-book.                                                                                                                                                                                                                             |
| 9   | Onboarding                | 🟡 Core flow done        | `/dashboard` handles zero books with a create-first-book form; new books get the category setup CTA. No dedicated `/new` route or welcome tour.                                                                                                                                                                 |
| 10  | Collaboration             | ⏸ Deferred               | No share modal, invites, or role enforcement beyond category/book write checks.                                                                                                                                                                                                                                 |

Legend: ✅ complete · 🟡 partial · 🔴 not started · ⏸ deferred

## What actually works today

- Email/password login and signup via Better Auth; `event.locals.user` / `event.locals.session` populate correctly.
- Authenticated `(app)` layout redirects to `/login` when there is no session.
- Sidebar: DB-backed book list, create/rename/delete with server validation and role checks, keyboard navigation (Arrow keys, Home/End), active-book highlight.
- `/dashboard`: redirects to the first book or shows a create-first-book form; `/dashboard/[bookId]` verifies membership and loads categories → merchants → transactions.
- Dashboard period: `?view=&year=&month=` drives the load and the header picker navigates to it, so the selected view survives reload and is shareable. Transactions — and therefore the drawer contents — are scoped to the selected month or year.
- Month view: category cards, budget progress, merchant rows, category jump bar, persisted add-item flow (owner/editor), and an empty state with a CTA to category setup. Spend totals reflect only the selected month.
- Year view: 12-month grid, category/item/entry/total rows, current-month highlight, CSV export, and a persisted per-category add-item flow. Only the selected year's transactions are loaded, and the load pre-aggregates category → item → month totals (local mutations re-run the same helper).
- Transaction drawer: view transactions, add, inline edit, delete with confirmation, discard-changes prompt, and persisted writes with server reconciliation.
- Settings shell: `/settings` redirects to `/settings/categories`, the rail and breadcrumb work across all four tabs, `/profile` redirects to `/settings/profile`, and the app sidebar is hidden on `/settings/*`.
- Localisation: region presets fill in currency, time zone, date/time/number formats, and week start; every field remains editable and persists to `user_setting`. The formats section shows a live preview. Theme (light/dark/system) applies through the `(app)` layout; density is persisted for screens that adopt compact spacing. Language is shown read-only as English.
- Category Library: book selector (via `?book=<id>`), name/icon search, show-archived toggle and active count, create/edit sheet, archive/restore/delete, and persisted color/description/monthly cap. Owner/editor can write; viewers are read-only.
- Empty book flow: a new book's month and year views both point at `/settings/categories?book=<id>`.
- `npm run check` → **0 errors, 6 warnings** (3 placeholder `href="#"` links in `SidebarSharedList` and existing state-capture warnings).

## Queued redesign (not implemented)

The next schema change reworks merchants and soft deletes. Nothing below is in the codebase yet.

- **`merchant`** becomes a global, case-insensitive autofill registry: `id`, `name`, `isActive`, audit columns; unique `lower(name)`; no `categoryId` / `sortOrder`.
- **`merchant_month`** becomes the authoritative per-month record: `id`, `merchantId` (nullable, `onDelete: 'set null'`), `name` snapshot, `categoryId`, `year`, `month`, `sortOrder`, `isActive`, audit columns; unique `(lower(name), categoryId, year, month)`; index on `(categoryId, year, month)`.
- **`budget_transaction`** points at `merchant_month.id` via `merchantMonthId`; keeps its own `isActive`.
- **`isActive`** replaces `category.isArchived` and `budget_book.isArchived` and is added to `budget_book_member`, `user_setting`, `merchant`, `merchant_month`, and `budget_transaction`. Better Auth tables are excluded because `npm run auth:schema` regenerates them.
- **Add-item flow:** find-or-create the registry row by `lower(name)`, canonicalise casing, then insert/reactivate the `merchant_month` assignment for the chosen category and month. Adding a transaction resolves/creates the assignment from the transaction date's month.
- **Year view "+ Add Item"** asks for an explicit month instead of assuming `?month=` or today.
- **Soft deletes:** removing a merchant from a month deactivates its `merchant_month` row; deleting a transaction, category, or book sets `isActive = false`. Permanent category delete is removed; archive/restore remain.
- **Autofill UI is a later phase:** an authenticated suggestion endpoint ranked by the user's books first, then the global registry, and a combobox/datalist that still accepts free text.

## Known deviations from TASKS.md / schema

- Items are stored in a table named **`merchant`**, transactions in **`budget_transaction`** (TASKS.md calls them `item` / `transaction`). Today `merchant` is still category-scoped (`categoryId`, `sortOrder`) and `budget_transaction.itemId` points at `merchant.id`; the queued redesign moves category/month ownership to `merchant_month` and changes the transaction FK to `merchantMonthId`.
- `category.isArchived` and `budget_book.isArchived` are still the active hidden flags; the queued redesign replaces them with `isActive` (inverted) and adds `isActive` to the remaining app tables.
- The queued design keeps `merchant_month.merchantId` as a nullable provenance/ranking link rather than a display dependency; each assignment stores its own `name` snapshot.
- **`budgetBook` has no `ownerId`**; it uses `createdBy` / `updatedBy` plus `budgetBookMember.role`.
- The per-book route is **`/dashboard/[bookId]`**, not a root `[bookId]`.
- Login lives under `(landing)/login`, not `(auth)/login` (there is no `(auth)` group).
- `PROGRESS.md` was referenced by TASKS.md but missing until this file was created.
- `userSetting` exists (created with defaults on first Settings visit). Theme applies app-wide via the `(app)` layout; density is stored but has no global CSS effect yet, and date/time/number formats are stored plus previewed in Settings but not yet threaded through every formatter.
- `category_color` enum values are duplicated in `schema.ts` because drizzle-kit cannot resolve the `$lib` alias; keep them in sync with `CATEGORY_COLOR_KEYS`.
- `src/lib/data/sample-books.ts`, `sample-book-data.ts`, and most of `sample-category-library.ts` are now unused.
- Dashboard periods live in the URL (`?view=&year=&month=`); missing or invalid values fall back to today. The transaction drawer is period-scoped — it lists only transactions inside the loaded range.
- The year view's "+ Add Category" navigates to the Settings Category Library instead of opening a dashboard form.
- **Dropped (out of spec):** "Book budget rules" (`budgetPeriodStartDay`, `carryOverEnabled`, `startingBalance` / `updateBookBudgetRules`). They had no dashboard behavior and were removed from the app and DB schema. If they return, re-spec the period/carryover math first.

## Infrastructure state

- Postgres is running via `docker compose` (`budgetbook-db-1`, host port `5433`).
- Tables present: `user`, `session`, `account`, `verification`, `budget_book`, `budget_book_member`, `category`, `merchant`, `budget_transaction`. `category_color` enum is applied. `merchant_month` is not created yet, and `merchant` still has `category_id` / `sort_order`.
- Row counts at last check (2026-12-05): `user` = 1; `budget_book` = 1; `category`, `merchant`, `budget_transaction` = 0.
- Available scripts: `dev`, `build`, `check`, `lint`, `format`, `db:start`, `db:push`, `db:generate`, `db:migrate`, `db:studio`, `auth:schema`.
- No test framework or test files are configured yet.

## Next steps (recommended order)

1. **Merchant schema redesign** — `merchant` registry, `merchant_month`, `merchantMonthId`, and `isActive` soft deletes (details in TASKS.md Milestones 1 and 4).
2. **Merchant autofill** — suggestion endpoint and combobox after the schema/flow change.
3. **Settings** — build the Profile tab (name/email/password, sessions, export, delete account).
4. **Polish** — loading/empty/error states, focus trap, mobile layout, remove the now-unused sample data files, tests.

## Verification

```bash
npm run dev        # app at http://localhost:5173
npm run check      # svelte-check
npm run db:studio  # inspect tables
docker compose ps  # confirm Postgres is up
```
