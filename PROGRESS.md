# BudgetBook — Progress

> Last updated: **2026-12-07**. Task-level detail lives in [TASKS.md](TASKS.md). Product/architecture reference: [PLANNING.md](PLANNING.md).

## TL;DR

- **Books, categories, merchants, and transactions are persisted.** The sidebar, `/dashboard/[bookId]`, the transaction drawer, and the Settings Category Library all read from Postgres and write through form actions.
- **Transaction writes now hit the database.** Add/edit/delete go through `createTransaction` / `updateTransaction` / `deleteTransaction`; IDs come from Postgres and the drawer reconciles the server rows into local state.
- **Dashboard periods are URL-driven.** `?view=&year=&month=` selects the month/year, and `budget_transaction` is filtered to that range, so month-view sums finally match the monthly budget.
- **Server layer now covers**: login/signup, book create/rename/delete, merchant create, transaction create/update/delete, and category create/update/archive/restore/delete.
- **First-run guidance is in place.** A newly created book lands on an empty month view with a "Set up categories" CTA that opens `/settings/categories?book=<id>`.
- **Book budget rules were dropped.** They were not part of the spec and were not wired into any dashboard behavior, so the UI/schema/server code was removed.
- **Next critical path**: build the Profile tab.

## Milestone status

| #   | Milestone                 | Status                   | Notes                                                                                                                                                                                                             |
| --- | ------------------------- | ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0   | Environment & Better Auth | ✅ Complete              | `.env`, generated auth schema, DB push, session guard all working. Optional Google OAuth not configured.                                                                                                          |
| 1   | Database schema           | ✅ Complete              | All app tables exist; `category` now has `description`, `color` (enum), and `is_archived`.                                                                                                                        |
| 2   | Route & layout shell      | ✅ Complete              | `(landing)` + `(app)` groups with a session guard.                                                                                                                                                                |
| 3   | Sidebar                   | ✅ Complete              | Book list is DB-backed with create/rename/delete actions and keyboard navigation. "Shared with me" is still hardcoded.                                                                                            |
| 4   | Month dashboard           | 🟡 Share deferred        | `/dashboard/[bookId]` validates membership, loads the selected month (`?year=&month=`), and links to category setup when empty. Merchant and transaction writes persist. "Share" has no modal yet (Milestone 10). |
| 5   | Transaction drawer        | ✅ Complete              | Add, edit, and delete persist through `createTransaction` / `updateTransaction` / `deleteTransaction`; the drawer reconciles server rows and IDs are DB-generated.                                                |
| 6   | Year view                 | ✅ Complete              | 12-month grid + CSV export. Year load is filtered to `?year=` and pre-aggregates category → item → month totals server-side. "Add Category" links to Settings; "Add Item" persists via `createItem`.              |
| 7   | Settings page             | 🟡 Category Library live | Rail, nested routes, redirects, sidebar suppression in place. Category Library, Notifications, and Localisation are persisted. Profile is still a placeholder.                                                  |
| 8   | Login polish              | 🟡 Partial               | Styled centered card. Missing: logo/wordmark, Google toggle, redirect-to-last-book.                                                                                                                               |
| 9   | Onboarding                | 🟡 Core flow done        | `/dashboard` handles zero books with a create-first-book form; new books get the category setup CTA. No dedicated `/new` route or welcome tour.                                                                   |
| 10  | Collaboration             | ⏸ Deferred               | No share modal, invites, or role enforcement beyond category/book write checks.                                                                                                                                   |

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

## Known deviations from TASKS.md / schema

- Items are stored in a table named **`merchant`**, transactions in **`budget_transaction`** (TASKS.md calls them `item` / `transaction`).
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
- Tables present: `user`, `session`, `account`, `verification`, `budget_book`, `budget_book_member`, `category`, `merchant`, `budget_transaction`. `category_color` enum is applied.
- Row counts at last check (2026-12-05): `user` = 1; `budget_book` = 1; `category`, `merchant`, `budget_transaction` = 0.
- Available scripts: `dev`, `build`, `check`, `lint`, `format`, `db:start`, `db:push`, `db:generate`, `db:migrate`, `db:studio`, `auth:schema`.
- No test framework or test files are configured yet.

## Next steps (recommended order)

1. **Settings** — build the Profile tab (name/email/password, sessions, export, delete account).
2. **Polish** — loading/empty/error states, focus trap, mobile layout, remove the now-unused sample data files, tests.

## Verification

```bash
npm run dev        # app at http://localhost:5173
npm run check      # svelte-check
npm run db:studio  # inspect tables
docker compose ps  # confirm Postgres is up
```
