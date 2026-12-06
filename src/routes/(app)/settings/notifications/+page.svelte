<script lang="ts">
	import { enhance } from '$app/forms';
	import type { SubmitFunction } from '@sveltejs/kit';
	import { page } from '$app/state';
	import { Bell, Mail } from '@lucide/svelte';
	import { Button } from '@/components/ui/button';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let emailNotifications = $state(false);
	let digestFrequency = $state<'off' | 'daily' | 'weekly'>('weekly');
	let notifyOverBudget = $state(true);
	let notifyAtPercent = $state(80);
	let saving = $state(false);

	$effect(() => {
		emailNotifications = data.settings.emailNotifications;
		digestFrequency = data.settings.digestFrequency;
		notifyOverBudget = data.settings.notifyOverBudget;
		notifyAtPercent = data.settings.notifyAtPercent;
	});

	const form = $derived(
		page.form as { action?: string; success?: boolean; message?: string } | null
	);
	const saveError = $derived(
		form?.action === 'updateNotifications' && form.success === false
			? (form.message ?? 'Could not save notification settings.')
			: null
	);
	const saved = $derived(form?.action === 'updateNotifications' && form.success === true);

	const handleSubmit: SubmitFunction = () => {
		saving = true;
		return async ({ update }) => {
			saving = false;
			await update({ reset: false });
		};
	};
</script>

<div class="flex flex-wrap items-end justify-between gap-6">
	<div>
		<h2 class="text-3xl font-bold tracking-tight text-foreground">Notifications</h2>
		<p class="mt-2 text-lg text-muted-foreground">Choose how BudgetBook keeps you in the loop.</p>
	</div>
</div>

<form
	method="POST"
	action="?/updateNotifications"
	use:enhance={handleSubmit}
	class="mt-8 flex flex-col gap-6"
>
	<section class="rounded-xl bg-surface-container-lowest p-6 shadow-atmospheric-sm sm:p-8">
		<div class="flex items-start gap-4">
			<span
				class="flex size-11 shrink-0 items-center justify-center rounded-xl bg-surface-container-low text-primary"
			>
				<Mail class="size-5" strokeWidth={1.5} />
			</span>
			<div class="min-w-0 flex-1">
				<h3 class="text-lg font-bold text-foreground">Email notifications</h3>
				<p class="mt-1 text-sm text-muted-foreground">
					Receive budget updates by email. Delivery is not wired up yet; your preference is saved
					for when it is.
				</p>
			</div>
			<label class="relative inline-flex shrink-0 cursor-pointer items-center">
				<span class="sr-only">Enable email notifications</span>
				<input
					type="checkbox"
					name="emailNotifications"
					class="peer sr-only"
					bind:checked={emailNotifications}
				/>
				<span
					class="h-7 w-12 rounded-full bg-surface-container-highest transition-colors peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-ring after:absolute after:top-0.5 after:left-0.5 after:size-6 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-5"
				></span>
			</label>
		</div>

		<div class="mt-8 grid gap-6 border-t border-outline-variant/40 pt-6 sm:max-w-md">
			<label class="block">
				<span
					class="mb-2 block text-[10px] font-bold tracking-widest text-muted-foreground uppercase"
				>
					Digest frequency
				</span>
				<input type="hidden" name="digestFrequency" value={digestFrequency} />
				<select
					bind:value={digestFrequency}
					disabled={!emailNotifications}
					class="w-full rounded-lg bg-surface-container-low px-3 py-2.5 text-sm font-semibold text-foreground focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary disabled:cursor-not-allowed disabled:opacity-60"
				>
					<option value="off">Off</option>
					<option value="daily">Daily</option>
					<option value="weekly">Weekly</option>
				</select>
				<p class="mt-2 text-xs text-muted-foreground">
					How often to send a summary when email notifications are enabled.
				</p>
			</label>
		</div>
	</section>

	<section class="rounded-xl bg-surface-container-lowest p-6 shadow-atmospheric-sm sm:p-8">
		<div class="flex items-start gap-4">
			<span
				class="flex size-11 shrink-0 items-center justify-center rounded-xl bg-surface-container-low text-primary"
			>
				<Bell class="size-5" strokeWidth={1.5} />
			</span>
			<div>
				<h3 class="text-lg font-bold text-foreground">Budget alerts</h3>
				<p class="mt-1 text-sm text-muted-foreground">
					Pick which spending warnings you want to receive.
				</p>
			</div>
		</div>

		<div class="mt-8 flex flex-col gap-6 border-t border-outline-variant/40 pt-6">
			<label class="flex items-start justify-between gap-4">
				<span class="min-w-0">
					<span class="block text-sm font-semibold text-foreground">Over-budget alert</span>
					<span class="mt-1 block text-sm text-muted-foreground">
						Let me know when a category goes over its monthly cap.
					</span>
				</span>
				<input
					type="checkbox"
					name="notifyOverBudget"
					class="peer sr-only"
					bind:checked={notifyOverBudget}
				/>
				<span
					class="relative mt-0.5 inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full bg-surface-container-highest transition-colors peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-ring after:absolute after:top-0.5 after:left-0.5 after:size-6 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-5"
					aria-hidden="true"
				></span>
			</label>

			<label class="block sm:max-w-md">
				<span
					class="mb-2 block text-[10px] font-bold tracking-widest text-muted-foreground uppercase"
				>
					Warning threshold
				</span>
				<div class="relative">
					<input
						type="number"
						name="notifyAtPercent"
						min="1"
						max="100"
						step="1"
						inputmode="numeric"
						bind:value={notifyAtPercent}
						class="w-full rounded-lg bg-surface-container-low px-3 py-2.5 pr-10 text-sm font-semibold text-foreground focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary"
					/>
					<span
						class="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm font-semibold text-muted-foreground"
					>
						%
					</span>
				</div>
				<p class="mt-2 text-xs text-muted-foreground">
					Warn me when a category reaches this much of its monthly cap.
				</p>
			</label>
		</div>
	</section>

	<div class="flex flex-wrap items-center gap-4">
		<Button type="submit" class="px-6 font-semibold" disabled={saving}>
			{saving ? 'Saving...' : 'Save notification settings'}
		</Button>
		{#if saveError}
			<p class="text-sm text-destructive" role="status">{saveError}</p>
		{:else if saved}
			<p class="text-sm text-muted-foreground" role="status">Settings saved.</p>
		{/if}
	</div>
</form>
