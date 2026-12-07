# BudgetBook — Task Breakdown

> Current status overview: [PROGRESS.md](PROGRESS.md). Reference: [PLANNING.md](PLANNING.md) · Mocks: `mocks/dashboard_screen.png`, `mocks/yearly_view_screen.png`, `mocks/transaction_drawer_screen.png`, `mocks/html mocks/settings_page.html`

> **Status snapshot (2026-12-07):** Milestones 0–3 complete and database-backed. Milestone 4 loads `/dashboard/[bookId]`, opens an empty-state setup CTA, and now filters transactions to the selected period from `?view=&year=&month=`; the date picker is wired to that URL state. Milestone 5 is complete — add/edit/delete persist to Postgres. Milestone 6 is complete — the year load is bounded to the selected year and pre-aggregates category → item → month totals server-side. Milestone 7 has its navigation shell, a shared settings layout load, a persisted Category Library (create/edit/archive/delete via form actions), persisted notification preferences, and a persisted Localisation tab (currency, region defaults, time zone, formats, week start, theme, density); profile is still a placeholder. Milestone 9's first-book creation and first-run category guidance are done. Milestones 8 and 10 not started. **Queued next: the Milestone 1/4 merchant schema redesign** — `merchant` becomes a global case-insensitive autofill registry, a new `merchant_month` table owns the per-month assignment, `budget_transaction` points at `merchant_month`, and every app table moves to `isActive` soft deletes. Details in [PROGRESS.md](PROGRESS.md).

---

## Milestone 0 — Environment & Better Auth Bootstrap

> Most of `auth.ts` and `hooks.server.ts` are already wired up. These are the remaining one-time setup steps.

### Environment variables

- [x] Create `.env` (gitignored) with:
  - `DATABASE_URL` — Postgres connection string matching `compose.yaml`
  - `BETTER_AUTH_SECRET` — random secret (e.g. `openssl rand -hex 32`)
  - `ORIGIN` — e.g. `http://localhost:5173` for local dev

### Auth schema generation

- [x] Run `npm run auth:schema` to generate Better Auth tables into `src/lib/server/db/auth.schema.ts` (currently still a placeholder)
- [x] Re-export `auth.schema.ts` from `src/lib/server/db/schema.ts` (already has `export * from './auth.schema'` — verify it resolves after generation)
- [x] Run `npm run db:push` to apply the generated auth tables (`user`, `session`, `account`, `verification`) to Postgres

### Optional auth providers

- [ ] To add Google OAuth: install `@better-auth/oauth-providers`, add `socialProviders: { google: { ... } }` to `auth.ts`, add `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` to `.env`

### Verify

- [x] Start the app (`npm run dev`) and confirm `/api/auth/sign-in/email` responds
- [x] Log in via the existing demo login page and confirm `event.locals.user` / `event.locals.session` are populated

---

## Milestone 1 — Database Schema & Migrations

- [x] Replace placeholder `task` table in `src/lib/server/db/schema.ts` with the full app schema
- [x] Define `budgetBook` table — `id`, `name`, `createdBy`, `createdAt`, `updatedBy`, `updatedAt` (ownership comes from `budgetBookMember.role`, there is no separate `ownerId`)
- [x] Define `budgetBookMember` table — `bookId`, `userId`, `role` (`owner | editor | viewer`)
- [x] Define `category` table — `id`, `bookId`, `name`, `icon`, `budgetAmount` (monthly ceiling), `sortOrder`
- [x] Define `item` table (named `merchant` in the actual schema) — original shape: `id`, `categoryId`, `name`, `sortOrder`, `createdBy` (userId), `createdAt`, `updatedBy` (userId), `updatedAt`. **Superseded by the registry/assignment redesign below.**
- [x] Define `transaction` table (named `budgetTransaction` / `budget_transaction`) — `id`, `itemId`, `amount`, `transactionDate`, `note`, `createdBy` (userId), `createdAt`, `updatedBy` (userId), `updatedAt`. **`itemId` is being replaced by `merchantMonthId`.**
- [x] Add foreign key relations and indexes (bookId, categoryId, itemId, date, createdBy) — FKs and indexes are in place; no Drizzle `relations()` helpers for app tables yet
- [x] `createdBy` / `updatedBy` on `item` and `transaction` reference the auth `user` table, enabling per-user attribution in shared books
- **Merchant scope (original, superseded):** a merchant row belonged to exactly one category, so the same name could appear in several categories as separate rows. The redesign below makes `merchant` a global autofill registry and moves category/month ownership to `merchant_month`.
- [x] Run `npm run db:push` to apply schema to local Postgres
- [x] Verify schema with `npm run db:studio`

### Merchant registry & monthly assignments (redesign — queued)

> `merchant` is a global, case-insensitive autofill pool only. `merchant_month` is the authoritative per-month record: it carries the category, year/month, display name, order, and `isActive`. Existing assignments never depend on the registry row for display, so registry edits/deactivation cannot rewrite or hide another user's data.

- [ ] Reshape `merchant` into the global registry: `id`, `name`, `isActive` (default true), audit columns. Drop `categoryId` and `sortOrder`. Add a unique index on `lower(name)`.
- [ ] Add `merchant_month`: `id` (uuid PK), `merchantId` → `merchant.id` (`onDelete: 'set null'`, nullable), `name` (text, display snapshot), `categoryId` → `category.id` (cascade), `year` (smallint), `month` (smallint), `sortOrder` (integer), `isActive` (default true), audit columns.
- [ ] Add `merchant_month` constraints/indexes: unique on `(lower(name), categoryId, year, month)`; index on `(categoryId, year, month)`; checks for `month` 1–12 and `year` 1900–2200.
- [ ] Point `budget_transaction` at `merchant_month.id` via `merchantMonthId` (cascade); add `budget_transaction.isActive`; index on `merchantMonthId`.
- [ ] Add `isActive` (default true) to every app table: `budget_book_member`, `user_setting`, `merchant`, `merchant_month`, `budget_transaction`; replace `budget_book.isArchived` and `category.isArchived` with `isActive` (invert the meaning). Exclude Better Auth tables — `npm run auth:schema` regenerates them.
- [ ] Update Drizzle relations: `category → merchant_month`, `merchant → merchant_month`, `merchant_month → merchant/category/transactions`, `budget_transaction → merchant_month`.
- [ ] Run `npm run db:push` (or `db:generate` + a hand-written global-dedupe/assignment backfill if preserving data) and verify `merchant_month` plus the new columns in `npm run db:studio`.

---

## Milestone 2 — Route & Layout Shell

### Route groups

- [x] Create the `(landing)` route group for public pages, including login and signup
- [x] Create `src/routes/(app)/` group directory

### Auth guard

- [x] Create `src/routes/(app)/+layout.server.ts` — redirect to `/login` if no session
- [x] Create `src/routes/(app)/+layout.svelte` — renders Sidebar + child route content

### Root cleanup

- [x] Keep the root layout and global CSS in place for the route groups

---

## Milestone 3 — Sidebar

> Reference: left panel in `mocks/dashboard_screen.png`

### Components (`src/lib/components/sidebar/`)

- [x] `Sidebar.svelte` — full-height sidebar shell
- [x] `SidebarBookList.svelte` — "MY BUDGET BOOKS" section, backed by the server-loaded book list with create/rename/delete form actions
- [x] `SidebarSharedList.svelte` — "SHARED WITH ME" section UI (still three hardcoded placeholder entries)
- [x] `SidebarSettingsLink.svelte` — settings icon + label, links to `/settings`
- [x] `SidebarUserAvatar.svelte` — user avatar area
- [x] `SidebarSignout.svelte` — sign-out control

### Wiring

- [x] Load user's budget books in `(app)/+layout.server.ts` and pass to layout
- [x] Replace placeholder book entries and `#` links with database-backed navigation to a selected book
- [x] Point `SidebarUserAvatar` at `/settings/profile` — the account nav button deep-links to the Profile tab inside Settings. `SidebarSettingsLink` keeps opening `/settings`, which defaults to Category Library.

---

## Milestone 4 — Book Dashboard (Month View)

> Reference: `mocks/dashboard_screen.png`

> Books are database-backed and live at `/dashboard/[bookId]`. Categories, merchants, and transactions all load from and write to Postgres.

### Server

- [x] Create `src/routes/(app)/dashboard/[bookId]/+page.server.ts` (nested under `/dashboard`, not a root `[bookId]` route)
  - [x] Validate `bookId`, check membership
  - [x] Load categories + merchants + transactions, filtered to the selected period
  - [x] Parse `?view=&year=&month=` and derive inclusive `YYYY-MM-DD` bounds (invalid values fall back to today)
  - [x] Filter `budget_transaction.transaction_date` between those bounds inside `getBookDashboardData`
  - [x] Return typed `PageData`

### Page

- [x] Create `src/routes/(app)/dashboard/[bookId]/+page.svelte`
  - [x] Conditionally render `<MonthView>` or `<YearView>` based on active toggle — handled by `src/lib/components/dashboard/Dashboard.svelte`

### `PageHeader` component

> Top bar visible in both views

- [x] Book title on the left
- [x] Month/Year toggle (pill/tab switcher)
- [x] Month/year date picker — drives the URL (`?view=&year=&month=`), so the selected period survives reload and is shareable
- [ ] "Share" button (opens share modal — deferred to Milestone 10)

### `MonthView` component (`src/lib/components/dashboard/month-view/`)

- [x] `MonthView.svelte` — category navigation and scrollable list of category sections
- [x] Month view empty state for a book with no categories, with a "Set up categories" CTA that opens `/settings/categories?book=<bookId>`

### `CategoryCard` component

- [x] `CategoryCard.svelte` — category card with icon, budget/spend summary, progress indicator, merchant rows, and add-item UI
- [x] Clicking a merchant row opens the transaction drawer
- [x] Persist category data (name, description, icon, colour, monthly cap, archive flag) through Settings form actions
- [x] Persist merchant creation; the add-item row in both month and year views now saves via the `createItem` form action
- [x] Persist transaction add/edit/delete through the `createTransaction`, `updateTransaction`, and `deleteTransaction` form actions

### Merchant registry & monthly assignments (redesign — queued)

> The schema changes live under Milestone 1. `merchant` is a global autofill registry; `merchant_month` owns the per-month assignment and name snapshot; `budget_transaction` points at `merchant_month`. A merchant must be added to each category in each month it is used. Removing a merchant from a month is a soft delete on `merchant_month`; restoring flips it back. Single-transaction delete is also a soft delete.

#### Server

- [ ] Rewrite `src/lib/server/merchants.ts`:
  - [ ] `findOrCreateMerchant(name)` — trim, case-insensitive lookup on `lower(name)`, canonicalise casing to the registry row, insert on miss (race-safe with `onConflictDoNothing` + reselect)
  - [ ] `createMerchantAssignment` — owner/editor check, category-belongs-to-book check, find-or-create registry row, insert/reactivate `merchant_month` for the chosen year/month with per-category-month `sortOrder`
  - [ ] `removeMerchantForPeriod` / `restoreMerchantForPeriod` — toggle `merchant_month.isActive`; no `deletionGroupId` is needed because hiding the assignment hides its transactions
- [ ] Rewrite `getBookDashboardData` to accept `{ view, year, month }`:
  - [ ] Month view: active `merchant_month` rows for the single `(year, month)`
  - [ ] Year view: active `merchant_month` rows for all 12 months of the year
  - [ ] Join `merchant` and active `category`; filter inactive books/categories/assignments
  - [ ] Load and map transactions by `merchantMonthId`, filtering `isActive = true` and the period date range
- [ ] Update `src/lib/server/transactions.ts`:
  - [ ] Authorise through `merchant_month` → `category` → book membership
  - [ ] `createTransaction` resolves/creates the assignment from the transaction date's month, then inserts with `merchantMonthId`
  - [ ] `updateTransaction` re-points `merchantMonthId` when the date moves across months
  - [ ] `deleteTransaction` sets `isActive = false`
- [ ] Update `src/lib/server/book-actions.ts`: `createItem` accepts `year`/`month`; add `removeItemForMonth` / `restoreItemForMonth`; transaction actions send `merchantId` + `categoryId` + date.
- [ ] Soft-delete conversions: `deleteBook` sets `budget_book.isActive = false`; category archive/restore map to `category.isActive`; remove `deleteCategory` entirely.

#### Month view

- [ ] Load only the selected month's assignments; transactions are scoped to that assignment.
- [ ] Add a per-merchant "Remove from [Month]" action with confirmation; owner/editor only.
- [ ] Close `TransactionDrawer` if the selected merchant is removed.
- [ ] Add a "Show removed (N)" toggle and Restore action for the selected month.
- [ ] Update `Dashboard.svelte` state on remove/restore and reconcile the returned assignment after add.

#### Year view

- [ ] `aggregateYear` groups assignments by `(merchantId, categoryId)` so a merchant used in several months renders as one item row with merged monthly columns and entries.
- [ ] Hide inactive assignments from monthly totals, `EntryRow`, CSV export, and the drawer.
- [ ] "+ Add Item" must ask for an explicit month (Jan–Dec) — do not assume the `?month=` URL value or today.
- [ ] Update `onAddItem` to `(categoryId, name, year, month)`; month view passes its active period, year view passes the user-selected month.
- [ ] Pass the filtered `entries` (not raw merchant transactions) to `TransactionDrawer` from `YearView.svelte`.

#### Access & tests

- [ ] Keep viewers read-only; hide remove/restore controls unless the role is owner/editor.
- [ ] Tests: case-insensitive registry reuse, assignment dedupe within category+month, remove/restore idempotency, month/year filtering, cross-month `updateTransaction`, and role checks.

> Autofill UI is a follow-up: add an authenticated `GET /api/merchants?q=` ranked by the user's books first then the global registry, and replace the add-item text input with a combobox/datalist while still allowing free text. The registry check stays server-side.

---

## Milestone 5 — Transaction Drawer

> Reference: `mocks/transaction_drawer_screen.png`

### Component (`src/lib/components/dashboard/month-view/TransactionDrawer.svelte`)

- [x] Slide-in drawer with header, book/category context, transaction list, total, and close control
- [x] Add Transaction button switches the drawer into an inline entry form
- [x] Validate description, positive amount, and date before accepting an entry
- [x] Cancel the draft, and confirm before discarding it when closing the drawer or pressing Escape

### Add Transaction form

- [x] Inline form within the drawer with date, description, and amount fields
- [x] Pass a valid new transaction to the dashboard and reconcile the saved row returned by the server
- [x] Edit an existing transaction from the drawer and persist the change
- [x] Delete a transaction from the drawer with a confirmation dialog and persist the deletion
- [x] Form actions in `[bookId]/+page.server.ts` — `createTransaction`, `updateTransaction`, `deleteTransaction`; the drawer reconciles the returned rows into local state
- [x] Server-side authorisation: only owners/editors can write; viewers are read-only

> Add/edit/delete now persists to `budget_transaction`; transaction IDs are generated by Postgres (`uuid` default), not the browser.

---

## Milestone 6 — Year View

> Reference: `mocks/yearly_view_screen.png`

### Components (`src/lib/components/year-view/`)

- [x] `YearView.svelte` — implement and connect a horizontally scrollable year view
- [x] `SpreadsheetToolbar.svelte` — "Yearly Budget Spreadsheet" title, Export CSV button, "+ Add Category" button
- [x] `SpreadsheetTable.svelte` — CSS grid / table for the 12-month layout
- [x] `ColumnHeaders.svelte` — "Category / Item" fixed column + Jan–Dec headers; current month visually highlighted
- [x] `CategoryRow.svelte` — bold row showing monthly category totals; "+" button to add an item
- [x] `ItemRow.svelte` (year variant) — indented under category, monthly amounts per column; opens `TransactionDrawer` on click
- [x] `EntryRow.svelte` — optional expandable sub-row showing individual dated entries (e.g. "March 1, 2026 – Bulk Supplies")
- [x] `TotalRow.svelte` — dark background, green text; sums all categories per month

> The year view reads the selected year's transactions from Postgres. The load runs `aggregateYear()` to produce category → item → month totals, which `SpreadsheetTable` renders directly; after a client mutation the dashboard re-runs the same helper against local state.

### Server

- [x] Load the selected year of transactions in `+page.server.ts` when year view is active (`from`/`to` come from the URL period)
- [x] Group/aggregate by category → item → month in the load function via `aggregateYear()`; `SpreadsheetTable` now renders pre-aggregated rows

### Actions

- [x] Export CSV — serialize year data to CSV and trigger download
- [x] "+ Add Category" UI — links to the book's Category Library in Settings
- [x] "+ Add Item" UI — per-category-row add flow
- [x] "+ Add Category" — handled by the Settings Category Library flow rather than a dashboard action
- [x] "+ Add Item" — form action `createItem` (triggered per category row)
- [ ] "+ Add Item" (redesign) — the inline form asks for an explicit month, then saves the assignment for that month via `createItem`; no URL/today fallback.

---

## Milestone 7 — Settings Page

> Reference: `mocks/html mocks/settings_page.html`

### Navigation contract

- The sidebar keeps both entry points exactly as mocked: the **gear** (`SidebarSettingsLink`) opens `/settings`; the **account button** (`SidebarUserAvatar`, labelled with the user's name) deep-links to `/settings/profile`.
- Settings uses nested routes, so the account entry is a real deep link rather than client-side tab state: `/settings/profile`, `/settings/categories`, `/settings/localisation`, `/settings/notifications`.
- `/settings` redirects to `/settings/categories` (the mock's active tab). `/profile` redirects to `/settings/profile`; the placeholder route is removed.
- The settings rail mirrors the mock's three items. Profile is a fourth tab, reachable from the sidebar account button and from an account chip pinned to the bottom of the settings rail.
- Settings renders its own rail instead of the app sidebar on `/settings/*`; the wordmark links back to the active book.
- Mobile bottom nav keeps the mock's three icons. Profile is reached from the account button, not a fourth nav item.

### Tab scope

- **Profile** — identity, security, data export, and account deletion.
- **Category Library** — categories for one book.
- **Localisation** — currency, region, timezone, formats, week start, theme, and density.
- **Notifications** — delivery channel, digest frequency, and alert types.

### Database & Schema Setup

- [x] Define `userSetting` as a typed table with one row per user (`userId` PK/FK → `user.id`, cascade on delete) instead of a generic key/value store:
  - `currency` (ISO 4217), `locale`, `timeZone`, `dateFormat`, `timeFormat`, `numberFormat`, `weekStart` (0–6)
  - `theme` (`light | dark | system`), `density` (`comfortable | compact`)
  - `emailNotifications` (bool), `digestFrequency` (`off | daily | weekly`), `notifyOverBudget` (bool), `notifyAtPercent` (int, default 80)
  - `updatedAt`
- [x] Make `userId` unique (primary key). Create the row with defaults on first visit to Settings via `getOrCreateUserSetting()` (`src/lib/server/user-settings.ts`).
- [x] Add `category.color` — a `category_color` PG enum mirroring `CATEGORY_COLOR_KEYS`, default `blue`.
- [x] Add `category.isArchived` (bool, default false). Archiving is the default destructive action; the row stays in the DB. **Queued: replace with `isActive` (inverted) in the schema redesign.**
- [x] Add `category.description` (text, nullable) — the Category Library sheet already captured it; it is now stored.
- [x] Add `budgetBook.isArchived` (bool, default false). (Book-level budget rules / period start / carryover / starting balance were dropped as out of spec.) **Queued: replace with `isActive`.**
- [x] Stay single-currency: one `currency` per user, no FX and no per-book currency override.
- [x] Run `npm run db:push` and verify in `npm run db:studio` (schema pushed; verify locally with `npm run db:studio`).

### Server-Side Implementation

- [x] Create `src/routes/(app)/settings/+layout.server.ts` — loads the signed-in user, the `userSetting` row (created with defaults on first visit), and books. The active book is still resolved by the categories page from `?book=`.
- [x] Create `src/routes/(app)/settings/categories/+page.server.ts` — loads categories for `?book=<id>` (falls back to the first book) and replaces `SAMPLE_CATEGORY_LIBRARY`; search/archived filters remain client state.
- [ ] `src/routes/(app)/settings/profile/+page.server.ts`
  - [ ] `updateProfile` — first/last name, email (Better Auth change-email flow)
  - [ ] `changePassword`
  - [ ] `revokeOtherSessions` — list `session` rows and sign out other devices
  - [ ] `exportAccountData` — full export (books, categories, merchants, transactions, settings) as JSON/CSV zip
  - [ ] `deleteAccount` — confirmation, export prompt first, cascade across auth and app tables
- [x] `src/routes/(app)/settings/categories/+page.server.ts`
  - [x] `createCategory`, `updateCategory` (name, description, icon, color, monthly cap)
  - [x] `archiveCategory` / `restoreCategory`
  - [x] Viewer role is read-only; owner/editor can write
  - [ ] Remove permanent category delete from the UI and server (`deleteCategory`); archive/restore become the only destructive action and map to `category.isActive`.
  - [ ] `reorderCategories` — persist `sortOrder`
  - [x] `src/routes/(app)/settings/localisation/+page.server.ts` — `updateLocalisation` for currency, region, timezone, formats, week start, theme, density
- [x] `src/routes/(app)/settings/notifications/+page.server.ts` — `updateNotifications` for email notifications, digest frequency, over-budget alert, and warning threshold; values validated server-side and persisted to `user_setting`
- [ ] Validate every action server-side. Respect `budgetBookMember.role` for category and budget-rule writes once role enforcement lands in Milestone 10 (viewers read-only).
- [ ] Notification delivery is blocked on an email transport: `src/lib/server/auth.ts` currently runs `emailAndPassword` with no provider configured. Wire SMTP/API before promising any email.

### User Interface Layout

- [x] `src/routes/(app)/settings/+layout.svelte` — the mock's rail, active states, and `SETTINGS / <TAB>` breadcrumb.
- [x] `src/routes/(app)/settings/+page.server.ts` — redirect to `/settings/categories`.
- [x] Suppress the app sidebar on `/settings/*` so the settings rail does not nest inside it.
- [x] `/profile` redirects to `/settings/profile`; the placeholder page is removed.
- [ ] **Profile tab** — name/email/password forms, session list with "sign out other devices", data export, delete-account dialog in a visually separated danger zone (tonal separation, not a 1px border, per `DESIGN.md`).
- [x] **Category Library tab** — book selector at the top (uses `?book=` and defaults to the first book); category grid per the mock; create/edit sheet with name, Lucide icon, preset color swatch, description, and monthly cap; archive/restore; delete confirmation; "Show archived" toggle. All changes persist to Postgres. **Queued: drop the delete confirmation and rename the filter around `isActive`.**
- [x] **Color choice** — eight preset swatches (`src/lib/settings/category-colors.ts`) mapped to contrast-safe icon/background pairs in light and dark. No free-form hex picker: it breaks the tonal palette and produces unreadable icons. Stored as a `category_color` enum key.
- [x] **Localisation tab** — currency, region (sets defaults), timezone, date format, 12/24h time, number format with a live preview, week start, theme, density. Theme and density sit here for now so we avoid a fifth tab; split into Appearance if this section grows.
- [x] **Language** — English only, shown read-only. No language dropdown until translations exist.
- [x] **Notifications tab** — email notifications, digest frequency, over-budget alert, and warning-threshold preference, persisted via `updateNotifications`. Email delivery is not wired up yet (no mail transport). Per-category granularity, approaching-budget, weekly-summary, and quiet hours remain out of scope.
- [x] **Archive behavior (categories)** — archived categories are filtered out of the dashboard load (month and year views) and still show in Settings when "Show archived" is on. **Queued: same behaviour keyed off `category.isActive`.**
- [ ] **Archive behavior (books)** — soft-deleted (`isActive = false`) books drop out of the sidebar's active list and can be restored; book-level restore UI is still TODO.

### Out of scope (deliberately)

- **Merchant management UI.** `merchant_month` carries the category + month assignment and `merchant` is now a global autofill registry, but there is still no separate Establishments/Providers tab or merchant rename/merge screen.
- **Multi-currency / FX**, **free-form color picker**, **per-category notification matrix**, **language switcher**, **2FA**, **quiet hours**.
- **Book management as a Settings tab.** Rename/archive/delete stays in the sidebar; members and roles belong to the Share modal (Milestone 10).

---

## Milestone 8 — Login Page Polish

- [x] Style `(landing)/login/+page.svelte` to match app design (centered card using design tokens). Note: there is no `(auth)` route group; login lives under `(landing)`
- [ ] Add app logo / wordmark
- [ ] "Sign in with Google" or email+password toggle (based on existing Better Auth config)
- [ ] Redirect to last visited book after login; fall back to first book or onboarding

---

## Milestone 9 — Onboarding Flow

- [x] Detect new user with no budget books after login — `/dashboard` redirects to the first book when one exists, otherwise shows the create-first-book screen (no separate `/new` route).
- [x] Form action `createBook` — inserts the book + owner member row in one transaction.
- [x] After creation, redirect to `/dashboard/<newBookId>`.
- [x] First-run guidance for an empty book: the month and year views show "No categories yet" with a "Set up categories" link to `/settings/categories?book=<bookId>`.

---

## Milestone 10 — Collaboration (Deferred)

- [ ] Share modal — input email, select role (editor/viewer), send invite
- [ ] Server action `inviteMember` — creates `budgetBookMember` row with pending status
- [ ] Accept/decline invite page or email link
- [ ] `SidebarSharedList` shows books where user is not the owner
- [x] Role-based access control: viewers cannot add/edit/delete transactions

---

## Cross-Cutting Concerns

### Error handling & loading states

- [ ] Skeleton loaders for `CategoryCard` and `SpreadsheetTable` while data loads
- [x] Empty state for a book with no categories yet (month + year views, with setup CTA)
- [ ] Error boundary / `+error.svelte` for `(app)` routes

### Accessibility

- [ ] Focus trap in `TransactionDrawer`
- [x] Keyboard navigation for sidebar book list — ArrowUp/ArrowDown/Home/End implemented in `SidebarBookList.svelte`
- [x] ARIA labels on icon-only buttons (close, add, export) — present on sidebar add/edit/delete, drawer close, and view toggles; re-audit as new icon buttons are added
- [ ] Colour contrast check on `ProgressBar` states (normal / warning / over-budget)

### Mobile / Responsive

- [ ] Sidebar collapses to bottom nav or hamburger on small screens
- [ ] `TransactionDrawer` takes full screen width on mobile
- [ ] Year view horizontal scroll works on touch devices

### Testing

- [ ] Unit tests for amount aggregation helpers (category totals, month sums)
- [ ] Integration tests for `addTransaction`, `createCategory`, `createItem` form actions
- [ ] Integration tests for merchant registry reuse, explicit-month `createItem`, and `merchant_month` soft delete/restore
- [ ] E2E smoke test: login → create book → add category → add transaction → verify in drawer

### Security / crypto (low priority — noted, not scheduled)

- [x] Removed `crypto.randomUUID()` from `TransactionDrawer.svelte`; transaction IDs now come from Postgres when the row is inserted.
- Never add the npm `crypto` package (v1.0.1, deprecated name-holding stub with no code); keep using the built-in Web Crypto API in the browser and `node:crypto` on the server.
