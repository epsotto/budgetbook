<script lang="ts">
	import Dashboard from '@/components/dashboard/Dashboard.svelte';

	let { data } = $props();
</script>

{#key data.book.bookId}
	<Dashboard
		bookId={data.book.bookId}
		bookName={data.book.name}
		bookRole={data.book.role}
		view={data.period.view}
		year={data.period.year}
		month={data.period.month}
		from={data.period.from}
		to={data.period.to}
		initialCategories={data.dashboard.categories}
		initialMerchantList={data.dashboard.merchantList}
		initialYearData={data.yearData}
	/>
{/key}
