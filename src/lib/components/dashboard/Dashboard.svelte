<script lang="ts">
	import type { BookRole } from '@/types/Books/budget-book';
	import type { Category } from '@/types/Settings/category';
	import MonthView from './month-view/MonthView.svelte';
	import YearView from '@/components/dashboard/year-view/YearView.svelte';
	import PageHeader from './PageHeader.svelte';
	import type { AddMerchantResult, Merchant } from '@/types/Transactions/merchant';
	import type {
		TransactionDeleteResult,
		TransactionDraft,
		TransactionItem,
		TransactionMutationResult
	} from '@/types/Transactions/transaction-item';
	import { deserialize } from '$app/forms';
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

	type TransactionActionData = { transaction?: TransactionItem; message?: string };

	function sortTransactions(transactions: TransactionItem[]) {
		return [...transactions].sort((a, b) => a.date.localeCompare(b.date));
	}

	async function submitTransactionAction(
		action: 'createTransaction' | 'updateTransaction' | 'deleteTransaction',
		fields: Record<string, string>
	): Promise<{ ok: true; data: TransactionActionData } | { ok: false; message: string }> {
		const formData = new FormData();
		for (const [key, value] of Object.entries(fields)) formData.set(key, value);

		try {
			const response = await fetch(`?/${action}`, {
				method: 'POST',
				body: formData,
				headers: { 'x-sveltekit-action': 'true' }
			});
			const result = deserialize(await response.text());

			if (result.type === 'success') {
				return { ok: true, data: (result.data ?? {}) as TransactionActionData };
			}

			if (result.type === 'failure') {
				return {
					ok: false,
					message:
						(result.data as TransactionActionData | undefined)?.message ??
						'Could not save the transaction.'
				};
			}

			return { ok: false, message: 'Could not save the transaction.' };
		} catch (error) {
			console.error(`Failed to run ${action}`, error);
			return { ok: false, message: 'Could not reach the server. Try again.' };
		}
	}

	async function handleTransactionAdded(
		merchantId: string,
		draft: TransactionDraft
	): Promise<TransactionMutationResult> {
		const result = await submitTransactionAction('createTransaction', {
			bookId,
			merchantId,
			date: draft.date,
			amount: draft.amount.toFixed(2),
			description: draft.description
		});

		if (!result.ok) return result;

		const transaction = result.data.transaction;
		if (!transaction) {
			return { ok: false, message: 'The transaction was saved but its details were missing.' };
		}

		merchantList = merchantList.map((merchant) =>
			merchant.id === merchantId
				? {
						...merchant,
						transactions: sortTransactions([...merchant.transactions, transaction])
					}
				: merchant
		);

		return { ok: true, transaction };
	}

	async function handleTransactionUpdated(
		merchantId: string,
		transactionId: string,
		draft: TransactionDraft
	): Promise<TransactionMutationResult> {
		const result = await submitTransactionAction('updateTransaction', {
			bookId,
			merchantId,
			transactionId,
			date: draft.date,
			amount: draft.amount.toFixed(2),
			description: draft.description
		});

		if (!result.ok) return result;

		const transaction = result.data.transaction;
		if (!transaction) {
			return { ok: false, message: 'The transaction was saved but its details were missing.' };
		}

		merchantList = merchantList.map((merchant) =>
			merchant.id === merchantId
				? {
						...merchant,
						transactions: sortTransactions(
							merchant.transactions.map((existing) =>
								existing.transactionId === transactionId ? transaction : existing
							)
						)
					}
				: merchant
		);

		return { ok: true, transaction };
	}

	async function handleTransactionDeleted(
		merchantId: string,
		transactionId: string
	): Promise<TransactionDeleteResult> {
		const result = await submitTransactionAction('deleteTransaction', {
			bookId,
			merchantId,
			transactionId
		});

		if (!result.ok) return result;

		merchantList = merchantList.map((merchant) =>
			merchant.id === merchantId
				? {
						...merchant,
						transactions: merchant.transactions.filter(
							(existing) => existing.transactionId !== transactionId
						)
					}
				: merchant
		);

		return { ok: true };
	}

	async function handleItemAdded(categoryId: string, name: string): Promise<AddMerchantResult> {
		const formData = new FormData();
		formData.set('bookId', bookId);
		formData.set('categoryId', categoryId);
		formData.set('name', name);

		try {
			// Ask the route's `createItem` action for JSON instead of a full navigation,
			// then reconcile the new row into local state so the view updates in place.
			const response = await fetch('?/createItem', {
				method: 'POST',
				body: formData,
				headers: { 'x-sveltekit-action': 'true' }
			});
			const result = deserialize(await response.text());

			if (result.type === 'success') {
				const merchant = (result.data as { merchant?: Merchant } | undefined)?.merchant;
				if (!merchant) {
					return { ok: false, message: 'The item was saved but its details were missing.' };
				}
				merchantList = [...merchantList, merchant];
				return { ok: true };
			}

			if (result.type === 'failure') {
				const message =
					(result.data as { message?: string } | undefined)?.message ?? 'Could not save the item.';
				return { ok: false, message };
			}

			return { ok: false, message: 'Could not save the item.' };
		} catch (error) {
			console.error('Failed to create item', error);
			return { ok: false, message: 'Could not reach the server. Try again.' };
		}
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
