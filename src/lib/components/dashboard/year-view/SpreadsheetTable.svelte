<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from '@/components/ui/button';
	import CategoryRow from './CategoryRow.svelte';
	import ColumnHeaders from './ColumnHeaders.svelte';
	import ItemRow from './ItemRow.svelte';
	import TotalRow from './TotalRow.svelte';
	import type { YearAggregate } from '@/types/Dashboard/year';
	import type { AddMerchantResult, Merchant } from '@/types/Transactions/merchant';

	let {
		bookId,
		yearData,
		canManageCategories,
		onSelectMerchant,
		onAddItem
	}: {
		bookId: string;
		yearData: YearAggregate;
		canManageCategories: boolean;
		onSelectMerchant: (merchant: Merchant) => void;
		onAddItem: (categoryId: string, name: string) => Promise<AddMerchantResult>;
	} = $props();

	const setupHref = $derived(`${resolve('/settings/categories')}?book=${bookId}`);

	const monthNames = Array.from({ length: 12 }, (_, index) =>
		new Date(Date.UTC(2024, index, 1)).toLocaleDateString('en-US', {
			month: 'short',
			timeZone: 'UTC'
		})
	);

	let currentMonth = $derived(
		yearData.year === new Date().getFullYear() ? new Date().getMonth() : -1
	);
</script>

<div
	class="custom-scrollbar overflow-x-auto rounded-xl bg-surface-container-lowest shadow-atmospheric-sm"
>
	<table class="w-full min-w-[1180px] border-collapse text-sm">
		<colgroup>
			<col class="w-64" />
			{#each monthNames as month (month)}
				<col class="w-24" />
			{/each}
		</colgroup>
		<thead>
			<ColumnHeaders months={monthNames} {currentMonth} />
		</thead>
		<tbody>
			{#if yearData.categories.length === 0}
				<tr>
					<td colspan={monthNames.length + 1} class="px-5 py-12 text-center text-muted-foreground">
						<div class="flex flex-col items-center gap-4">
							<span>No categories yet. Add a category to start tracking your yearly budget.</span>
							{#if canManageCategories}
								<Button href={setupHref} class="h-9">Set up categories</Button>
							{/if}
						</div>
					</td>
				</tr>
			{/if}
			{#each yearData.categories as group (group.category.id)}
				<CategoryRow
					category={group.category}
					monthly={group.monthly}
					months={monthNames}
					{currentMonth}
					canManage={canManageCategories}
					{onAddItem}
				/>
				{#each group.items as item (item.merchant.id)}
					<ItemRow
						merchant={item.merchant}
						entries={item.entries}
						monthly={item.monthly}
						months={monthNames}
						{currentMonth}
						onSelect={onSelectMerchant}
					/>
				{/each}
			{/each}
		</tbody>
		<tfoot>
			<TotalRow monthly={yearData.monthlyTotals} months={monthNames} {currentMonth} />
		</tfoot>
	</table>
</div>
