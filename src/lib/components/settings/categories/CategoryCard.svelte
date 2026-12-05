<script lang="ts">
	import { enhance } from '$app/forms';
	import type { SubmitFunction } from '@sveltejs/kit';
	import { Archive, MoreVertical, Pencil, RotateCcw, Trash2 } from '@lucide/svelte';
	import * as Popover from '@/components/ui/popover';
	import { categoryIcons, defaultIcon } from '@/icons';
	import { categoryTileStyle } from '@/settings/category-colors';
	import type { CategoryLibraryItem } from '@/types/Settings/category';

	let {
		category,
		bookId,
		canManage = true,
		onEdit
	}: {
		category: CategoryLibraryItem;
		bookId: string;
		canManage?: boolean;
		onEdit: (category: CategoryLibraryItem) => void;
	} = $props();

	let menuOpen = $state(false);

	let Icon = $derived(categoryIcons[category.icon] ?? defaultIcon);

	function handleEdit() {
		menuOpen = false;
		onEdit(category);
	}

	const handleArchive: SubmitFunction = () => {
		menuOpen = false;
		return async ({ update }) => {
			await update();
		};
	};

	const handleDelete: SubmitFunction = ({ cancel }) => {
		if (!confirm(`Delete "${category.name}"? This cannot be undone.`)) {
			cancel();
			return;
		}

		menuOpen = false;
		return async ({ update }) => {
			await update();
		};
	};
</script>

<article
	class="group flex flex-col rounded-xl bg-surface-container-lowest p-8 shadow-atmospheric-sm transition-transform duration-300 hover:-translate-y-1"
>
	<div class="mb-6 flex items-start justify-between">
		<div
			class="flex size-12 items-center justify-center rounded-lg"
			style={categoryTileStyle(category.color)}
		>
			<Icon class="size-6" strokeWidth={1.5} />
		</div>

		<Popover.Root bind:open={menuOpen}>
			<Popover.Trigger
				aria-label={`Category actions for ${category.name}`}
				class="rounded-full p-2 text-muted-foreground transition-colors hover:bg-surface-container-high disabled:opacity-50"
				disabled={!canManage}
			>
				<MoreVertical class="size-5" strokeWidth={1.5} />
			</Popover.Trigger>
			<Popover.Content
				align="end"
				class="gap-0 rounded-xl bg-surface-container-lowest p-1.5 shadow-atmospheric-md ring-foreground/5"
			>
				<button
					type="button"
					class="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors hover:bg-surface-container-low"
					onclick={handleEdit}
				>
					<Pencil class="size-4" strokeWidth={1.5} />
					Edit category
				</button>
				<form
					method="POST"
					action={category.isArchived ? '?/restoreCategory' : '?/archiveCategory'}
					class="contents"
					use:enhance={handleArchive}
				>
					<input type="hidden" name="bookId" value={bookId} />
					<input type="hidden" name="categoryId" value={category.id} />
					<button
						type="submit"
						class="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors hover:bg-surface-container-low"
					>
						{#if category.isArchived}
							<RotateCcw class="size-4" strokeWidth={1.5} />
							Restore category
						{:else}
							<Archive class="size-4" strokeWidth={1.5} />
							Archive category
						{/if}
					</button>
				</form>
				<form method="POST" action="?/deleteCategory" class="contents" use:enhance={handleDelete}>
					<input type="hidden" name="bookId" value={bookId} />
					<input type="hidden" name="categoryId" value={category.id} />
					<button
						type="submit"
						class="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-destructive transition-colors hover:bg-destructive/10"
					>
						<Trash2 class="size-4" strokeWidth={1.5} />
						Delete category
					</button>
				</form>
			</Popover.Content>
		</Popover.Root>
	</div>

	<h3 class="mb-1 text-xl font-bold">{category.name}</h3>
	<p class="mb-6 text-sm text-muted-foreground">{category.description}</p>

	<div class="-mx-8 mt-auto -mb-8 rounded-b-xl bg-surface-container-low/60 px-8 py-6">
		<div class="mb-1 text-[10px] font-bold tracking-widest text-muted-foreground uppercase">
			{category.isArchived ? 'Archived' : 'Monthly cap'}
		</div>
		<div class="text-2xl font-black">${category.budget.toFixed(2)}</div>
	</div>
</article>
