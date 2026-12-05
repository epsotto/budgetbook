<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { Plus } from '@lucide/svelte';
	import BookBudgetRules from '@/components/settings/categories/BookBudgetRules.svelte';
	import CategoryCard from '@/components/settings/categories/CategoryCard.svelte';
	import CategoryFormSheet from '@/components/settings/categories/CategoryFormSheet.svelte';
	import CategoryLibraryToolbar from '@/components/settings/categories/CategoryLibraryToolbar.svelte';
	import { Button } from '@/components/ui/button';
	import { DEFAULT_BOOK_RULES } from '@/data/sample-category-library';
	import type { BookBudgetRules as BookBudgetRulesType } from '@/types/Settings/budget-rules';
	import type { CategoryLibraryItem } from '@/types/Settings/category';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const books = $derived(data.books ?? []);
	const categories = $derived(data.categories ?? []);
	const selectedBookId = $derived(data.selectedBookId ?? '');

	let search = $state('');
	let showArchived = $state(false);
	let sheetOpen = $state(false);
	let editingCategory = $state<CategoryLibraryItem | null>(null);
	let rulesByBook = $state<Record<string, BookBudgetRulesType>>({});

	const activeBook = $derived(books.find((book) => book.bookId === selectedBookId) ?? null);
	const activeCount = $derived(categories.filter((category) => !category.isArchived).length);
	const canManage = $derived(Boolean(activeBook) && activeBook?.role !== 'viewer');
	const canEditRules = $derived(activeBook?.role === 'owner');

	const actionForm = $derived(
		page.form as { action?: string; success?: boolean; message?: string } | null
	);
	const actionError = $derived(
		actionForm &&
			actionForm.success === false &&
			['archiveCategory', 'restoreCategory', 'deleteCategory'].includes(actionForm.action ?? '')
			? (actionForm.message ?? 'Could not update this category.')
			: null
	);

	const visibleCategories = $derived(
		categories.filter((category) => {
			if (!showArchived && category.isArchived) return false;
			const query = search.trim().toLowerCase();
			if (!query) return true;
			return [category.name, category.description, category.icon].some((field) =>
				field.toLowerCase().includes(query)
			);
		})
	);

	function selectBook(bookId: string) {
		if (!bookId || bookId === selectedBookId) return;
		// resolve() only handles pathnames, so the search param is appended manually.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		void goto(`${resolve('/settings/categories')}?book=${encodeURIComponent(bookId)}`, {
			keepFocus: true,
			noScroll: true
		});
	}

	function openCreate() {
		editingCategory = null;
		sheetOpen = true;
	}

	function openEdit(category: CategoryLibraryItem) {
		editingCategory = category;
		sheetOpen = true;
	}
</script>

<div class="flex flex-wrap items-end justify-between gap-6">
	<div>
		<h2 class="text-3xl font-bold tracking-tight">Category Library</h2>
		<p class="mt-2 text-lg text-muted-foreground">
			Define the buckets that shape every month in {activeBook?.name ?? 'your budget book'}.
		</p>
	</div>
	<Button
		class="h-auto rounded-xl px-6 py-3 font-semibold shadow-lg shadow-primary/20"
		disabled={!canManage}
		onclick={openCreate}
	>
		<Plus />
		Add new category
	</Button>
</div>

<CategoryLibraryToolbar
	{books}
	{selectedBookId}
	onSelectBook={selectBook}
	bind:search
	bind:showArchived
	{activeCount}
/>

{#if actionError}
	<p class="mt-4 rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive" role="status">
		{actionError}
	</p>
{/if}

{#if visibleCategories.length > 0}
	<div class="mt-8 grid grid-cols-1 gap-8 md:grid-cols-3">
		{#each visibleCategories as category (category.id)}
			<CategoryCard {category} bookId={selectedBookId} {canManage} onEdit={openEdit} />
		{/each}
	</div>
{:else}
	<div class="mt-8 rounded-xl bg-surface-container-low p-8 text-center text-muted-foreground">
		{search.trim()
			? `No categories match “${search.trim()}”.`
			: 'No categories here yet. Add one to get started.'}
	</div>
{/if}

<BookBudgetRules
	bookName={activeBook?.name ?? 'this book'}
	rules={rulesByBook[selectedBookId] ?? DEFAULT_BOOK_RULES}
	canEdit={canEditRules}
	onChange={(rules) => (rulesByBook[selectedBookId] = rules)}
/>

<CategoryFormSheet
	bind:open={sheetOpen}
	category={editingCategory}
	bookId={selectedBookId}
	{canManage}
/>
