<script lang="ts">
	import type { BookRole } from '@/types/Books/budget-book';
	import type { Category } from '@/types/Settings/category';
	import MonthView from './month-view/MonthView.svelte';
	import YearView from '@/components/dashboard/year-view/YearView.svelte';
	import PageHeader from './PageHeader.svelte';
	import type { Merchant } from '@/types/Transactions/merchant';
	import type { TransactionItem } from '@/types/Transactions/transaction-item';
	import { untrack } from 'svelte';

	let {
		bookId,
		bookName,
		bookRole,
		view = 'month',
		initialCategories = [],
		initialMerchantList = []
	}: {
		bookId: string;
		bookName: string;
		bookRole: BookRole;
		view?: string;
		initialCategories?: Category[];
		initialMerchantList?: Merchant[];
	} = $props();

	// The dashboard is keyed by bookId in the page, so a new instance is created on
	// every book switch. Read the props untracked to make that one-time snapshot explicit.
	const canManageCategories = untrack(() => bookRole !== 'viewer');
	let headerHeight = $state(0);
	let categories = $state<Category[]>(untrack(() => initialCategories));
	let merchantList = $state<Merchant[]>(untrack(() => initialMerchantList));

	function handleTransactionAdded(merchantId: string, transaction: TransactionItem) {
		merchantList = merchantList.map((merchant) =>
			merchant.id === merchantId
				? { ...merchant, transactions: [...merchant.transactions, transaction] }
				: merchant
		);
	}

	function handleTransactionUpdated(merchantId: string, transaction: TransactionItem) {
		merchantList = merchantList.map((merchant) =>
			merchant.id === merchantId
				? {
						...merchant,
						transactions: merchant.transactions.map((existing) =>
							existing.transactionId === transaction.transactionId ? transaction : existing
						)
					}
				: merchant
		);
	}

	function handleTransactionDeleted(merchantId: string, transactionId: string) {
		merchantList = merchantList.map((merchant) =>
			merchant.id === merchantId
				? {
						...merchant,
						transactions: merchant.transactions.filter(
							(transaction) => transaction.transactionId !== transactionId
						)
					}
				: merchant
		);
	}

	function handleItemAdded(categoryId: string, name: string) {
		merchantList = [
			...merchantList,
			{
				id: crypto.randomUUID(),
				name,
				categoryId,
				transactions: []
			}
		];
	}

	function handleViewChange(newView: string) {
		view = newView;
	}
</script>

<div style="--sticky-header-offset: {headerHeight}px">
	<div bind:clientHeight={headerHeight} class="sticky top-0 z-30 bg-background">
		<PageHeader {bookName} {view} onViewChange={handleViewChange} />
	</div>
	{#if view === 'month'}
		<MonthView
			{bookId}
			{bookName}
			{categories}
			{canManageCategories}
			{merchantList}
			onTransactionAdded={handleTransactionAdded}
			onTransactionUpdated={handleTransactionUpdated}
			onTransactionDeleted={handleTransactionDeleted}
			onAddItem={handleItemAdded}
		/>
	{:else if view === 'year'}
		<YearView
			{bookId}
			{bookName}
			{categories}
			{canManageCategories}
			{merchantList}
			onTransactionAdded={handleTransactionAdded}
			onTransactionUpdated={handleTransactionUpdated}
			onTransactionDeleted={handleTransactionDeleted}
			onAddItem={handleItemAdded}
		/>
	{/if}
</div>
