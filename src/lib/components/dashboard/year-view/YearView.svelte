<script lang="ts">
	import type { YearAggregate } from '@/types/Dashboard/year';
	import type { AddMerchantResult, Merchant } from '@/types/Transactions/merchant';
	import type {
		TransactionDeleteResult,
		TransactionDraft,
		TransactionMutationResult
	} from '@/types/Transactions/transaction-item';
	import SpreadsheetTable from './SpreadsheetTable.svelte';
	import SpreadsheetToolbar from './SpreadsheetToolbar.svelte';
	import TransactionDrawer from '@/components/dashboard/month-view/TransactionDrawer.svelte';

	let {
		bookId,
		bookName,
		year,
		canManageCategories,
		yearData,
		onTransactionAdded,
		onTransactionUpdated,
		onTransactionDeleted,
		onAddItem
	}: {
		bookId: string;
		bookName: string;
		year: number;
		canManageCategories: boolean;
		yearData: YearAggregate;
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

	const monthNames = Array.from({ length: 12 }, (_, index) =>
		new Date(Date.UTC(2024, index, 1)).toLocaleDateString('en-US', {
			month: 'short',
			timeZone: 'UTC'
		})
	);

	let transactionDrawerOpen = $state(false);
	let selectedMerchantId = $state<string | null>(null);
	let selectedItem = $derived(
		yearData.categories
			.flatMap((group) => group.items)
			.find((item) => item.merchant.id === selectedMerchantId) ?? null
	);
	let selectedMerchant = $derived(selectedItem?.merchant ?? null);
	let selectedCategoryName = $derived(
		yearData.categories.find((group) =>
			group.items.some((item) => item.merchant.id === selectedMerchantId)
		)?.category.name ?? 'Uncategorised'
	);

	function handleSelectMerchant(merchant: Merchant) {
		selectedMerchantId = merchant.id;
		transactionDrawerOpen = true;
	}

	function escapeCsv(value: string | number) {
		const text = String(value);
		return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
	}

	function handleExportCsv() {
		const rows: (string | number)[][] = [['Category', 'Item', ...monthNames, 'Total']];

		for (const group of yearData.categories) {
			if (group.items.length === 0) {
				rows.push([
					group.category.name,
					'',
					...group.monthly.map((amount) => amount.toFixed(2)),
					group.monthly.reduce((sum, amount) => sum + amount, 0).toFixed(2)
				]);
				continue;
			}

			for (const item of group.items) {
				rows.push([
					group.category.name,
					item.merchant.name,
					...item.monthly.map((amount) => amount.toFixed(2)),
					item.monthly.reduce((sum, amount) => sum + amount, 0).toFixed(2)
				]);
			}
		}

		rows.push([
			'Total',
			'',
			...yearData.monthlyTotals.map((amount) => amount.toFixed(2)),
			yearData.total.toFixed(2)
		]);

		const csv = rows.map((row) => row.map(escapeCsv).join(',')).join('\n');
		const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
		const url = URL.createObjectURL(blob);
		const anchor = document.createElement('a');

		anchor.href = url;
		anchor.download = `budgetbook-${year}.csv`;
		anchor.click();
		URL.revokeObjectURL(url);
	}
</script>

<div class="flex flex-1 flex-col gap-6 p-8 pt-4">
	<SpreadsheetToolbar onExportCsv={handleExportCsv} {bookId} canManage={canManageCategories} />
	<SpreadsheetTable
		{bookId}
		{yearData}
		{canManageCategories}
		onSelectMerchant={handleSelectMerchant}
		{onAddItem}
	/>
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
