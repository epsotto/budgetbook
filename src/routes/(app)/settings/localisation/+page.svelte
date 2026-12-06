<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import type { SubmitFunction } from '@sveltejs/kit';
	import {
		AlignJustify,
		Clock3,
		Globe2,
		List,
		Monitor,
		Moon,
		Palette,
		Sun,
		Wallet
	} from '@lucide/svelte';
	import { Button } from '@/components/ui/button';
	import {
		CURRENCIES,
		DATE_FORMATS,
		DENSITIES,
		NUMBER_FORMATS,
		REGIONS,
		THEMES,
		TIME_FORMATS,
		TIME_ZONE_GROUPS,
		WEEK_STARTS,
		formatDatePreview,
		formatMoneyPreview,
		formatNumberPreview,
		formatTimePreview,
		getWeekStartLabel,
		type DateFormat,
		type Density,
		type NumberFormat,
		type Theme,
		type TimeFormat,
		type WeekStart
	} from '@/settings/localisation';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let currency = $state('USD');
	let locale = $state('en-US');
	let timeZone = $state('UTC');
	let dateFormat = $state<DateFormat>('YYYY-MM-DD');
	let timeFormat = $state<TimeFormat>('24h');
	let numberFormat = $state<NumberFormat>('1,234.56');
	let weekStart = $state<WeekStart>(1);
	let theme = $state<Theme>('system');
	let density = $state<Density>('comfortable');
	let saving = $state(false);

	$effect(() => {
		currency = data.settings.currency;
		locale = data.settings.locale;
		timeZone = data.settings.timeZone;
		dateFormat = data.settings.dateFormat as DateFormat;
		timeFormat = data.settings.timeFormat as TimeFormat;
		numberFormat = data.settings.numberFormat as NumberFormat;
		weekStart = data.settings.weekStart as WeekStart;
		theme = data.settings.theme;
		density = data.settings.density;
	});

	const form = $derived(
		page.form as { action?: string; success?: boolean; message?: string } | null
	);
	const saveError = $derived(
		form?.action === 'updateLocalisation' && form.success === false
			? (form.message ?? 'Could not save localisation settings.')
			: null
	);
	const saved = $derived(form?.action === 'updateLocalisation' && form.success === true);

	const knownCurrencies = $derived(CURRENCIES.some((option) => option.code === currency));
	const knownRegions = $derived(REGIONS.some((region) => region.locale === locale));
	const knownTimeZones = $derived(
		TIME_ZONE_GROUPS.some((group) => group.zones.some((zone) => zone.value === timeZone))
	);

	const previewDate = $derived(formatDatePreview(dateFormat, locale));
	const previewTime = $derived(formatTimePreview(timeFormat));
	const previewMoney = $derived(formatMoneyPreview(currency, locale, numberFormat));
	const previewNumber = $derived(formatNumberPreview(numberFormat));
	const weekStartLabel = $derived(getWeekStartLabel(weekStart));

	const themeIcons = { light: Sun, dark: Moon, system: Monitor } as const;
	const densityIcons = { comfortable: AlignJustify, compact: List } as const;

	function applyRegion(nextLocale: string) {
		locale = nextLocale;
		const region = REGIONS.find((option) => option.locale === nextLocale);
		if (!region) return;

		currency = region.currency;
		timeZone = region.timeZone;
		dateFormat = region.dateFormat;
		timeFormat = region.timeFormat;
		numberFormat = region.numberFormat;
		weekStart = region.weekStart;
	}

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
		<h2 class="text-3xl font-bold tracking-tight text-foreground">Localisation</h2>
		<p class="mt-2 text-lg text-muted-foreground">
			Set how money, dates, and time appear across BudgetBook.
		</p>
	</div>
</div>

<form
	method="POST"
	action="?/updateLocalisation"
	use:enhance={handleSubmit}
	class="mt-8 flex flex-col gap-6"
>
	<section class="rounded-xl bg-surface-container-lowest p-6 shadow-atmospheric-sm sm:p-8">
		<div class="flex items-start gap-4">
			<span
				class="flex size-11 shrink-0 items-center justify-center rounded-xl bg-surface-container-low text-primary"
			>
				<Globe2 class="size-5" strokeWidth={1.5} />
			</span>
			<div class="min-w-0 flex-1">
				<h3 class="text-lg font-bold text-foreground">Region &amp; currency</h3>
				<p class="mt-1 text-sm text-muted-foreground">
					Choose your region to fill in the usual currency, time zone, and formats, then adjust
					anything you like.
				</p>
			</div>
		</div>

		<div class="mt-8 grid gap-6 border-t border-outline-variant/40 pt-6 sm:grid-cols-2">
			<label class="block">
				<span
					class="mb-2 block text-[10px] font-bold tracking-widest text-muted-foreground uppercase"
				>
					Region
				</span>
				<select
					name="locale"
					bind:value={locale}
					onchange={(event) => applyRegion(event.currentTarget.value)}
					class="w-full rounded-lg bg-surface-container-low px-3 py-2.5 text-sm font-semibold text-foreground focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary"
				>
					{#if !knownRegions}
						<option value={locale}>{locale}</option>
					{/if}
					{#each REGIONS as region (region.locale)}
						<option value={region.locale}>{region.label}</option>
					{/each}
				</select>
				<p class="mt-2 text-xs text-muted-foreground">
					Changing the region resets the fields below to its defaults.
				</p>
			</label>

			<label class="block">
				<span
					class="mb-2 block text-[10px] font-bold tracking-widest text-muted-foreground uppercase"
				>
					Currency
				</span>
				<select
					name="currency"
					bind:value={currency}
					class="w-full rounded-lg bg-surface-container-low px-3 py-2.5 text-sm font-semibold text-foreground focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary"
				>
					{#if !knownCurrencies}
						<option value={currency}>{currency}</option>
					{/if}
					{#each CURRENCIES as option (option.code)}
						<option value={option.code}>{option.code} — {option.label}</option>
					{/each}
				</select>
				<p class="mt-2 text-xs text-muted-foreground">
					BudgetBook stores one currency per account; no conversion is applied.
				</p>
			</label>

			<div class="block">
				<span
					class="mb-2 block text-[10px] font-bold tracking-widest text-muted-foreground uppercase"
				>
					Language
				</span>
				<div
					class="flex items-center justify-between gap-3 rounded-lg bg-surface-container-low px-3 py-2.5"
				>
					<span class="text-sm font-semibold text-foreground">English</span>
					<span
						class="rounded-full bg-surface-container-high px-2.5 py-1 text-[10px] font-bold tracking-widest text-muted-foreground uppercase"
					>
						Read only
					</span>
				</div>
				<p class="mt-2 text-xs text-muted-foreground">
					Additional languages arrive once translations are available.
				</p>
			</div>
		</div>
	</section>

	<section class="rounded-xl bg-surface-container-lowest p-6 shadow-atmospheric-sm sm:p-8">
		<div class="flex items-start gap-4">
			<span
				class="flex size-11 shrink-0 items-center justify-center rounded-xl bg-surface-container-low text-primary"
			>
				<Clock3 class="size-5" strokeWidth={1.5} />
			</span>
			<div class="min-w-0 flex-1">
				<h3 class="text-lg font-bold text-foreground">Time zone &amp; calendar</h3>
				<p class="mt-1 text-sm text-muted-foreground">
					Used for day boundaries and for showing weeks in the right order.
				</p>
			</div>
		</div>

		<div class="mt-8 grid gap-6 border-t border-outline-variant/40 pt-6 sm:grid-cols-2">
			<label class="block">
				<span
					class="mb-2 block text-[10px] font-bold tracking-widest text-muted-foreground uppercase"
				>
					Time zone
				</span>
				<select
					name="timeZone"
					bind:value={timeZone}
					class="w-full rounded-lg bg-surface-container-low px-3 py-2.5 text-sm font-semibold text-foreground focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary"
				>
					{#if !knownTimeZones}
						<option value={timeZone}>{timeZone}</option>
					{/if}
					{#each TIME_ZONE_GROUPS as group (group.label)}
						<optgroup label={group.label}>
							{#each group.zones as zone (zone.value)}
								<option value={zone.value}>{zone.label}</option>
							{/each}
						</optgroup>
					{/each}
				</select>
				<p class="mt-2 text-xs text-muted-foreground">
					Stored as an IANA zone, so daylight-saving changes follow automatically.
				</p>
			</label>

			<label class="block">
				<span
					class="mb-2 block text-[10px] font-bold tracking-widest text-muted-foreground uppercase"
				>
					Week starts on
				</span>
				<select
					name="weekStart"
					bind:value={weekStart}
					class="w-full rounded-lg bg-surface-container-low px-3 py-2.5 text-sm font-semibold text-foreground focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary"
				>
					{#each WEEK_STARTS as day (day.value)}
						<option value={day.value}>{day.label}</option>
					{/each}
				</select>
				<p class="mt-2 text-xs text-muted-foreground">
					Weeks in calendars and date pickers begin on {weekStartLabel}.
				</p>
			</label>
		</div>
	</section>

	<section class="rounded-xl bg-surface-container-lowest p-6 shadow-atmospheric-sm sm:p-8">
		<div class="flex items-start gap-4">
			<span
				class="flex size-11 shrink-0 items-center justify-center rounded-xl bg-surface-container-low text-primary"
			>
				<Wallet class="size-5" strokeWidth={1.5} />
			</span>
			<div class="min-w-0 flex-1">
				<h3 class="text-lg font-bold text-foreground">Formats</h3>
				<p class="mt-1 text-sm text-muted-foreground">
					Pick how dates, times, and amounts are written.
				</p>
			</div>
		</div>

		<div class="mt-8 grid gap-6 border-t border-outline-variant/40 pt-6 sm:grid-cols-2">
			<label class="block">
				<span
					class="mb-2 block text-[10px] font-bold tracking-widest text-muted-foreground uppercase"
				>
					Date format
				</span>
				<select
					name="dateFormat"
					bind:value={dateFormat}
					class="w-full rounded-lg bg-surface-container-low px-3 py-2.5 text-sm font-semibold text-foreground focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary"
				>
					{#each DATE_FORMATS as option (option.value)}
						<option value={option.value}>{option.sample} · {option.value}</option>
					{/each}
				</select>
			</label>

			<label class="block">
				<span
					class="mb-2 block text-[10px] font-bold tracking-widest text-muted-foreground uppercase"
				>
					Number format
				</span>
				<select
					name="numberFormat"
					bind:value={numberFormat}
					class="w-full rounded-lg bg-surface-container-low px-3 py-2.5 text-sm font-semibold text-foreground focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary"
				>
					{#each NUMBER_FORMATS as option (option.value)}
						<option value={option.value}>{option.sample} · {option.value}</option>
					{/each}
				</select>
			</label>

			<fieldset class="sm:col-span-2">
				<legend
					class="mb-2 block text-[10px] font-bold tracking-widest text-muted-foreground uppercase"
				>
					Time format
				</legend>
				<div class="flex flex-wrap gap-2">
					{#each TIME_FORMATS as option (option.value)}
						<label class="cursor-pointer">
							<input
								type="radio"
								name="timeFormat"
								value={option.value}
								bind:group={timeFormat}
								class="peer sr-only"
							/>
							<span
								class="flex items-center gap-2 rounded-lg bg-surface-container-low px-4 py-2.5 text-sm font-semibold text-muted-foreground transition-colors peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-ring"
							>
								{option.label}
								<span class="text-xs font-medium opacity-70">{option.sample}</span>
							</span>
						</label>
					{/each}
				</div>
			</fieldset>
		</div>

		<div class="mt-6 rounded-xl bg-surface-container-low p-5" aria-live="polite">
			<p class="text-[10px] font-bold tracking-widest text-muted-foreground uppercase">
				Live preview
			</p>
			<div class="mt-4 grid gap-5 sm:grid-cols-3">
				<div>
					<p class="text-xs font-medium text-muted-foreground">Date</p>
					<p class="mt-1 text-lg font-bold text-foreground tabular-nums">{previewDate}</p>
				</div>
				<div>
					<p class="text-xs font-medium text-muted-foreground">Time</p>
					<p class="mt-1 text-lg font-bold text-foreground tabular-nums">{previewTime}</p>
				</div>
				<div>
					<p class="text-xs font-medium text-muted-foreground">Amount</p>
					<p class="mt-1 text-lg font-bold text-foreground tabular-nums">{previewMoney}</p>
				</div>
			</div>
			<p class="mt-4 text-xs text-muted-foreground">
				Long amounts read as <span class="font-semibold text-foreground">{previewNumber}</span>.
			</p>
		</div>
	</section>

	<section class="rounded-xl bg-surface-container-lowest p-6 shadow-atmospheric-sm sm:p-8">
		<div class="flex items-start gap-4">
			<span
				class="flex size-11 shrink-0 items-center justify-center rounded-xl bg-surface-container-low text-primary"
			>
				<Palette class="size-5" strokeWidth={1.5} />
			</span>
			<div class="min-w-0 flex-1">
				<h3 class="text-lg font-bold text-foreground">Appearance</h3>
				<p class="mt-1 text-sm text-muted-foreground">
					Theme and density live here for now so Settings keeps three tabs.
				</p>
			</div>
		</div>

		<div class="mt-8 grid gap-6 border-t border-outline-variant/40 pt-6 sm:grid-cols-2">
			<fieldset>
				<legend
					class="mb-2 block text-[10px] font-bold tracking-widest text-muted-foreground uppercase"
				>
					Theme
				</legend>
				<div class="grid grid-cols-3 gap-2">
					{#each THEMES as option (option.value)}
						{@const Icon = themeIcons[option.value]}
						<label class="cursor-pointer">
							<input
								type="radio"
								name="theme"
								value={option.value}
								bind:group={theme}
								class="peer sr-only"
							/>
							<span
								class="flex flex-col items-center gap-1.5 rounded-lg bg-surface-container-low px-2 py-3 text-xs font-semibold text-muted-foreground transition-colors peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-ring"
							>
								<Icon class="size-4" strokeWidth={1.5} />
								{option.label}
							</span>
						</label>
					{/each}
				</div>
				<p class="mt-2 text-xs text-muted-foreground">
					System follows your device's light or dark preference.
				</p>
			</fieldset>

			<fieldset>
				<legend
					class="mb-2 block text-[10px] font-bold tracking-widest text-muted-foreground uppercase"
				>
					Density
				</legend>
				<div class="grid grid-cols-2 gap-2">
					{#each DENSITIES as option (option.value)}
						{@const Icon = densityIcons[option.value]}
						<label class="cursor-pointer">
							<input
								type="radio"
								name="density"
								value={option.value}
								bind:group={density}
								class="peer sr-only"
							/>
							<span
								class="flex flex-col items-center gap-1.5 rounded-lg bg-surface-container-low px-2 py-3 text-xs font-semibold text-muted-foreground transition-colors peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-ring"
							>
								<Icon class="size-4" strokeWidth={1.5} />
								{option.label}
							</span>
						</label>
					{/each}
				</div>
				<p class="mt-2 text-xs text-muted-foreground">
					Your density preference is saved; compact spacing rolls out as screens adopt it.
				</p>
			</fieldset>
		</div>
	</section>

	<div class="flex flex-wrap items-center gap-4">
		<Button type="submit" class="px-6 font-semibold" disabled={saving}>
			{saving ? 'Saving...' : 'Save localisation settings'}
		</Button>
		{#if saveError}
			<p class="text-sm text-destructive" role="status">{saveError}</p>
		{:else if saved}
			<p class="text-sm text-muted-foreground" role="status">Localisation saved.</p>
		{/if}
	</div>
</form>
