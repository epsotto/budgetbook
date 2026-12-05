<script lang="ts">
	import { resolve } from '$app/paths';
	import { Download, Plus } from '@lucide/svelte';
	import { Button } from '@/components/ui/button';

	let {
		onExportCsv,
		bookId,
		canManage
	}: {
		onExportCsv: () => void;
		bookId: string;
		canManage: boolean;
	} = $props();

	const setupHref = $derived(`${resolve('/settings/categories')}?book=${bookId}`);
</script>

<div class="flex flex-col gap-4">
	<div class="flex flex-wrap items-center justify-between gap-4">
		<div class="flex flex-col gap-0.5">
			<h2 class="text-xl font-semibold">Yearly Budget Spreadsheet</h2>
			<p class="text-sm text-muted-foreground">
				Monthly spending by category and item for the selected year.
			</p>
		</div>
		<div class="flex flex-wrap items-center gap-3">
			<Button variant="outline" class="h-10" onclick={onExportCsv}>
				<Download />
				Export CSV
			</Button>
			{#if canManage}
				<Button href={setupHref} class="h-10">
					<Plus />
					Add Category
				</Button>
			{/if}
		</div>
	</div>
</div>
