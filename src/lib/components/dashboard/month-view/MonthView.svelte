<script lang="ts">
	import { resolve } from '$app/paths';
	import { Plus } from '@lucide/svelte';
	import { Button } from '@/components/ui/button';
	import type { Category } from '@/types/Settings/category';
	import CategoryJumpBar from './CategoryJumpBar.svelte';
	import CategorySections from './CategorySections.svelte';
	import TransactionDrawer from './TransactionDrawer.svelte';
	import type { AddMerchantResult, Merchant } from '@/types/Transactions/merchant';
	import type {
		TransactionDeleteResult,
		TransactionDraft,
		TransactionMutationResult
	} from '@/types/Transactions/transaction-item';

	let {
		bookId,
		categories,
		bookName,
		canManageCategories,
		merchantList,
		onTransactionAdded,
		onTransactionUpdated,
		onTransactionDeleted,
		onAddItem
	}: {
		bookId: string;
		categories: Category[];
		bookName: string;
		canManageCategories: boolean;
		merchantList: Merchant[];
		onTransactionAdded: (
			merchantId: string,
			draft: TransactionDraft
		) => Promise<TransactionMutationResult>;
		onTransactionUpdated: (
			merchantId: string,
			transactionId: string,
			draft: TransactionDraft
		) => Promise<TransactionMutationResult>;
		onTransactionDeleted: (
			merchantId: string,
			transactionId: string
		) => Promise<TransactionDeleteResult>;
		onAddItem: (categoryId: string, name: string) => Promise<AddMerchantResult>;
	} = $props();

	const setupHref = $derived(`${resolve('/settings/categories')}?book=${bookId}`);

	let activeCategoryId = $state(categories?.[0]?.name ?? '');
	let jumpBarHeight = $state(0);
	let scrollDebounceTimer: ReturnType<typeof setTimeout> | undefined;
	let transactionDrawerOpen = $state(false);
	let selectedMerchantId = $state<string | null>(null);
	let selectedMerchant = $derived(
		merchantList.find((merchant) => merchant.id === selectedMerchantId) ?? null
	);
	let selectedCategoryName = $derived(
		categories.find((category) => category.id === selectedMerchant?.categoryId)?.name ??
			'Uncategorised'
	);

	const SCROLL_DEBOUNCE_MS = 150;

	function handleCategoryClick(id: string) {
		clearTimeout(scrollDebounceTimer);
		activeCategoryId = id;
	}

	function handleMerchantClick(merchant: Merchant) {
		selectedMerchantId = merchant.id;
		transactionDrawerOpen = true;
	}

	$effect(() => {
		const observer = new IntersectionObserver(
			(entries) => {
				const visible = entries.find((e) => e.isIntersecting);
				if (visible) {
					const id = visible.target.id.replace('cat-', '');
					clearTimeout(scrollDebounceTimer);
					scrollDebounceTimer = setTimeout(() => {
						activeCategoryId = id;
					}, SCROLL_DEBOUNCE_MS);
				}
			},
			{ rootMargin: '-20% 0px -60% 0px' }
		);

		const sections = document.querySelectorAll('[data-category-section]');
		sections.forEach((el) => observer.observe(el));

		return () => {
			observer.disconnect();
			clearTimeout(scrollDebounceTimer);
		};
	});
</script>

<div class="width-full flex flex-1 flex-col p-8 pt-0" style="--jump-bar-height: {jumpBarHeight}px;">
	{#if categories.length === 0}
		<div class="flex flex-1 items-center justify-center py-16">
			<div
				class="flex w-full max-w-xl flex-col items-center gap-4 rounded-xl border border-border bg-surface-container-lowest p-10 text-center shadow-atmospheric-sm"
			>
				<div
					class="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary"
				>
					<Plus class="size-6" />
				</div>
				<div class="space-y-1">
					<h2 class="text-xl font-semibold">No categories yet</h2>
					<p class="text-sm text-muted-foreground">
						Categories are the buckets your spending lives in. Set up your first few to start
						budgeting in {bookName}.
					</p>
				</div>
				{#if canManageCategories}
					<Button href={setupHref} class="h-10">
						<Plus />
						Set up categories
					</Button>
				{:else}
					<p class="text-sm text-muted-foreground">
						Ask the book owner to add categories before you can start recording transactions.
					</p>
				{/if}
			</div>
		</div>
	{:else}
		<div
			bind:clientHeight={jumpBarHeight}
			class="sticky top-[var(--sticky-header-offset)] z-20 bg-linear-to-b from-background from-85% to-transparent pt-4 pb-4"
		>
			<CategoryJumpBar {categories} {activeCategoryId} onCategoryClick={handleCategoryClick} />
		</div>
		<div class="flex flex-1 flex-col gap-4 px-10 pb-12">
			{#each categories as category (category.name)}
				<div
					id="cat-{category.name}"
					data-category-section
					class="scroll-mt-[calc(var(--sticky-header-offset)_+_var(--jump-bar-height))]"
				>
					<CategorySections
						{category}
						merchants={merchantList}
						canManage={canManageCategories}
						onMerchantClick={handleMerchantClick}
						{onAddItem}
					/>
				</div>
			{/each}
		</div>
	{/if}
</div>

<TransactionDrawer
	open={transactionDrawerOpen}
	merchant={selectedMerchant}
	categoryName={selectedCategoryName}
	{bookName}
	onOpenChange={(state) => (transactionDrawerOpen = state)}
	{onTransactionAdded}
	{onTransactionUpdated}
	{onTransactionDeleted}
/>
