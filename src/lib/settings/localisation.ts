/**
 * Shared option lists and preview formatters for the Settings → Localisation
 * tab. The list values are stored verbatim in `user_setting`, so keep them
 * stable — validate against these helpers on the server.
 */

export const CURRENCIES = [
	{ code: 'USD', label: 'US Dollar' },
	{ code: 'EUR', label: 'Euro' },
	{ code: 'GBP', label: 'British Pound' },
	{ code: 'NZD', label: 'New Zealand Dollar' },
	{ code: 'AUD', label: 'Australian Dollar' },
	{ code: 'CAD', label: 'Canadian Dollar' },
	{ code: 'CHF', label: 'Swiss Franc' },
	{ code: 'JPY', label: 'Japanese Yen' },
	{ code: 'CNY', label: 'Chinese Yuan' },
	{ code: 'HKD', label: 'Hong Kong Dollar' },
	{ code: 'TWD', label: 'New Taiwan Dollar' },
	{ code: 'SGD', label: 'Singapore Dollar' },
	{ code: 'INR', label: 'Indian Rupee' },
	{ code: 'KRW', label: 'South Korean Won' },
	{ code: 'SEK', label: 'Swedish Krona' },
	{ code: 'NOK', label: 'Norwegian Krone' },
	{ code: 'DKK', label: 'Danish Krone' },
	{ code: 'PLN', label: 'Polish Złoty' },
	{ code: 'CZK', label: 'Czech Koruna' },
	{ code: 'HUF', label: 'Hungarian Forint' },
	{ code: 'RON', label: 'Romanian Leu' },
	{ code: 'TRY', label: 'Turkish Lira' },
	{ code: 'ZAR', label: 'South African Rand' },
	{ code: 'BRL', label: 'Brazilian Real' },
	{ code: 'MXN', label: 'Mexican Peso' },
	{ code: 'ARS', label: 'Argentine Peso' },
	{ code: 'CLP', label: 'Chilean Peso' },
	{ code: 'ILS', label: 'Israeli Shekel' },
	{ code: 'AED', label: 'UAE Dirham' },
	{ code: 'SAR', label: 'Saudi Riyal' },
	{ code: 'THB', label: 'Thai Baht' },
	{ code: 'MYR', label: 'Malaysian Ringgit' },
	{ code: 'IDR', label: 'Indonesian Rupiah' },
	{ code: 'PHP', label: 'Philippine Peso' },
	{ code: 'VND', label: 'Vietnamese Đồng' }
] as const;

export const DATE_FORMATS = [
	{ value: 'YYYY-MM-DD', sample: '2026-12-06' },
	{ value: 'DD/MM/YYYY', sample: '06/12/2026' },
	{ value: 'MM/DD/YYYY', sample: '12/06/2026' },
	{ value: 'DD.MM.YYYY', sample: '06.12.2026' },
	{ value: 'D MMM YYYY', sample: '6 Dec 2026' },
	{ value: 'MMM D, YYYY', sample: 'Dec 6, 2026' }
] as const;

export const TIME_FORMATS = [
	{ value: '24h', label: '24-hour', sample: '14:30' },
	{ value: '12h', label: '12-hour', sample: '2:30 PM' }
] as const;

export const NUMBER_FORMATS = [
	{ value: '1,234.56', sample: '1,234.56' },
	{ value: '1.234,56', sample: '1.234,56' },
	{ value: '1 234,56', sample: '1 234,56' },
	{ value: '1 234.56', sample: '1 234.56' }
] as const;

export const WEEK_STARTS = [
	{ value: 0, label: 'Sunday' },
	{ value: 1, label: 'Monday' },
	{ value: 2, label: 'Tuesday' },
	{ value: 3, label: 'Wednesday' },
	{ value: 4, label: 'Thursday' },
	{ value: 5, label: 'Friday' },
	{ value: 6, label: 'Saturday' }
] as const;

export const THEMES = [
	{ value: 'light', label: 'Light' },
	{ value: 'dark', label: 'Dark' },
	{ value: 'system', label: 'System' }
] as const;

export const DENSITIES = [
	{ value: 'comfortable', label: 'Comfortable' },
	{ value: 'compact', label: 'Compact' }
] as const;

export type DateFormat = (typeof DATE_FORMATS)[number]['value'];
export type TimeFormat = (typeof TIME_FORMATS)[number]['value'];
export type NumberFormat = (typeof NUMBER_FORMATS)[number]['value'];
export type WeekStart = (typeof WEEK_STARTS)[number]['value'];
export type Theme = (typeof THEMES)[number]['value'];
export type Density = (typeof DENSITIES)[number]['value'];

interface RegionDefaults {
	currency: string;
	timeZone: string;
	dateFormat: DateFormat;
	timeFormat: TimeFormat;
	numberFormat: NumberFormat;
	weekStart: WeekStart;
}

export interface RegionOption extends RegionDefaults {
	locale: string;
	label: string;
}

/**
 * Selecting a region resets the currency, time zone, formats, and week start to
 * that region's usual defaults. Individual fields stay editable afterwards.
 */
export const REGIONS: RegionOption[] = [
	{
		locale: 'en-US',
		label: 'United States (English)',
		currency: 'USD',
		timeZone: 'America/New_York',
		dateFormat: 'MM/DD/YYYY',
		timeFormat: '12h',
		numberFormat: '1,234.56',
		weekStart: 0
	},
	{
		locale: 'en-GB',
		label: 'United Kingdom (English)',
		currency: 'GBP',
		timeZone: 'Europe/London',
		dateFormat: 'DD/MM/YYYY',
		timeFormat: '24h',
		numberFormat: '1,234.56',
		weekStart: 1
	},
	{
		locale: 'en-NZ',
		label: 'New Zealand (English)',
		currency: 'NZD',
		timeZone: 'Pacific/Auckland',
		dateFormat: 'DD/MM/YYYY',
		timeFormat: '24h',
		numberFormat: '1,234.56',
		weekStart: 1
	},
	{
		locale: 'en-AU',
		label: 'Australia (English)',
		currency: 'AUD',
		timeZone: 'Australia/Sydney',
		dateFormat: 'DD/MM/YYYY',
		timeFormat: '24h',
		numberFormat: '1,234.56',
		weekStart: 1
	},
	{
		locale: 'en-CA',
		label: 'Canada (English)',
		currency: 'CAD',
		timeZone: 'America/Toronto',
		dateFormat: 'YYYY-MM-DD',
		timeFormat: '12h',
		numberFormat: '1,234.56',
		weekStart: 0
	},
	{
		locale: 'en-IE',
		label: 'Ireland (English)',
		currency: 'EUR',
		timeZone: 'Europe/Dublin',
		dateFormat: 'DD/MM/YYYY',
		timeFormat: '24h',
		numberFormat: '1,234.56',
		weekStart: 1
	},
	{
		locale: 'en-ZA',
		label: 'South Africa (English)',
		currency: 'ZAR',
		timeZone: 'Africa/Johannesburg',
		dateFormat: 'DD/MM/YYYY',
		timeFormat: '24h',
		numberFormat: '1 234.56',
		weekStart: 1
	},
	{
		locale: 'en-IN',
		label: 'India (English)',
		currency: 'INR',
		timeZone: 'Asia/Kolkata',
		dateFormat: 'DD/MM/YYYY',
		timeFormat: '12h',
		numberFormat: '1,234.56',
		weekStart: 1
	},
	{
		locale: 'en-SG',
		label: 'Singapore (English)',
		currency: 'SGD',
		timeZone: 'Asia/Singapore',
		dateFormat: 'DD/MM/YYYY',
		timeFormat: '24h',
		numberFormat: '1,234.56',
		weekStart: 1
	},
	{
		locale: 'de-DE',
		label: 'Germany (German)',
		currency: 'EUR',
		timeZone: 'Europe/Berlin',
		dateFormat: 'DD.MM.YYYY',
		timeFormat: '24h',
		numberFormat: '1.234,56',
		weekStart: 1
	},
	{
		locale: 'fr-FR',
		label: 'France (French)',
		currency: 'EUR',
		timeZone: 'Europe/Paris',
		dateFormat: 'DD/MM/YYYY',
		timeFormat: '24h',
		numberFormat: '1 234,56',
		weekStart: 1
	},
	{
		locale: 'es-ES',
		label: 'Spain (Spanish)',
		currency: 'EUR',
		timeZone: 'Europe/Madrid',
		dateFormat: 'DD/MM/YYYY',
		timeFormat: '24h',
		numberFormat: '1.234,56',
		weekStart: 1
	},
	{
		locale: 'it-IT',
		label: 'Italy (Italian)',
		currency: 'EUR',
		timeZone: 'Europe/Rome',
		dateFormat: 'DD/MM/YYYY',
		timeFormat: '24h',
		numberFormat: '1.234,56',
		weekStart: 1
	},
	{
		locale: 'nl-NL',
		label: 'Netherlands (Dutch)',
		currency: 'EUR',
		timeZone: 'Europe/Amsterdam',
		dateFormat: 'DD/MM/YYYY',
		timeFormat: '24h',
		numberFormat: '1.234,56',
		weekStart: 1
	},
	{
		locale: 'pt-PT',
		label: 'Portugal (Portuguese)',
		currency: 'EUR',
		timeZone: 'Europe/Lisbon',
		dateFormat: 'DD/MM/YYYY',
		timeFormat: '24h',
		numberFormat: '1 234,56',
		weekStart: 1
	},
	{
		locale: 'pt-BR',
		label: 'Brazil (Portuguese)',
		currency: 'BRL',
		timeZone: 'America/Sao_Paulo',
		dateFormat: 'DD/MM/YYYY',
		timeFormat: '24h',
		numberFormat: '1.234,56',
		weekStart: 0
	},
	{
		locale: 'sv-SE',
		label: 'Sweden (Swedish)',
		currency: 'SEK',
		timeZone: 'Europe/Stockholm',
		dateFormat: 'YYYY-MM-DD',
		timeFormat: '24h',
		numberFormat: '1 234,56',
		weekStart: 1
	},
	{
		locale: 'nb-NO',
		label: 'Norway (Norwegian)',
		currency: 'NOK',
		timeZone: 'Europe/Oslo',
		dateFormat: 'DD.MM.YYYY',
		timeFormat: '24h',
		numberFormat: '1 234,56',
		weekStart: 1
	},
	{
		locale: 'da-DK',
		label: 'Denmark (Danish)',
		currency: 'DKK',
		timeZone: 'Europe/Copenhagen',
		dateFormat: 'DD.MM.YYYY',
		timeFormat: '24h',
		numberFormat: '1.234,56',
		weekStart: 1
	},
	{
		locale: 'fi-FI',
		label: 'Finland (Finnish)',
		currency: 'EUR',
		timeZone: 'Europe/Helsinki',
		dateFormat: 'DD.MM.YYYY',
		timeFormat: '24h',
		numberFormat: '1 234,56',
		weekStart: 1
	},
	{
		locale: 'pl-PL',
		label: 'Poland (Polish)',
		currency: 'PLN',
		timeZone: 'Europe/Warsaw',
		dateFormat: 'DD.MM.YYYY',
		timeFormat: '24h',
		numberFormat: '1 234,56',
		weekStart: 1
	},
	{
		locale: 'cs-CZ',
		label: 'Czechia (Czech)',
		currency: 'CZK',
		timeZone: 'Europe/Prague',
		dateFormat: 'DD.MM.YYYY',
		timeFormat: '24h',
		numberFormat: '1 234,56',
		weekStart: 1
	},
	{
		locale: 'tr-TR',
		label: 'Türkiye (Turkish)',
		currency: 'TRY',
		timeZone: 'Europe/Istanbul',
		dateFormat: 'DD.MM.YYYY',
		timeFormat: '24h',
		numberFormat: '1.234,56',
		weekStart: 1
	},
	{
		locale: 'ja-JP',
		label: 'Japan (Japanese)',
		currency: 'JPY',
		timeZone: 'Asia/Tokyo',
		dateFormat: 'YYYY-MM-DD',
		timeFormat: '24h',
		numberFormat: '1,234.56',
		weekStart: 0
	},
	{
		locale: 'zh-CN',
		label: 'China (Simplified Chinese)',
		currency: 'CNY',
		timeZone: 'Asia/Shanghai',
		dateFormat: 'YYYY-MM-DD',
		timeFormat: '24h',
		numberFormat: '1,234.56',
		weekStart: 1
	},
	{
		locale: 'zh-TW',
		label: 'Taiwan (Traditional Chinese)',
		currency: 'TWD',
		timeZone: 'Asia/Taipei',
		dateFormat: 'YYYY-MM-DD',
		timeFormat: '24h',
		numberFormat: '1,234.56',
		weekStart: 0
	},
	{
		locale: 'ko-KR',
		label: 'South Korea (Korean)',
		currency: 'KRW',
		timeZone: 'Asia/Seoul',
		dateFormat: 'YYYY-MM-DD',
		timeFormat: '24h',
		numberFormat: '1,234.56',
		weekStart: 0
	}
];

export const TIME_ZONE_GROUPS = [
	{
		label: 'Universal',
		zones: [{ value: 'UTC', label: 'UTC (Coordinated Universal Time)' }]
	},
	{
		label: 'Pacific & Oceania',
		zones: [
			{ value: 'Pacific/Auckland', label: 'Auckland' },
			{ value: 'Pacific/Fiji', label: 'Fiji' },
			{ value: 'Australia/Sydney', label: 'Sydney' },
			{ value: 'Australia/Melbourne', label: 'Melbourne' },
			{ value: 'Australia/Brisbane', label: 'Brisbane' },
			{ value: 'Australia/Adelaide', label: 'Adelaide' },
			{ value: 'Australia/Perth', label: 'Perth' },
			{ value: 'Pacific/Honolulu', label: 'Honolulu' }
		]
	},
	{
		label: 'Americas',
		zones: [
			{ value: 'America/New_York', label: 'New York' },
			{ value: 'America/Chicago', label: 'Chicago' },
			{ value: 'America/Denver', label: 'Denver' },
			{ value: 'America/Los_Angeles', label: 'Los Angeles' },
			{ value: 'America/Anchorage', label: 'Anchorage' },
			{ value: 'America/Toronto', label: 'Toronto' },
			{ value: 'America/Vancouver', label: 'Vancouver' },
			{ value: 'America/Mexico_City', label: 'Mexico City' },
			{ value: 'America/Bogota', label: 'Bogotá' },
			{ value: 'America/Lima', label: 'Lima' },
			{ value: 'America/Santiago', label: 'Santiago' },
			{ value: 'America/Sao_Paulo', label: 'São Paulo' },
			{ value: 'America/Argentina/Buenos_Aires', label: 'Buenos Aires' }
		]
	},
	{
		label: 'Europe',
		zones: [
			{ value: 'Europe/London', label: 'London' },
			{ value: 'Europe/Dublin', label: 'Dublin' },
			{ value: 'Europe/Lisbon', label: 'Lisbon' },
			{ value: 'Europe/Paris', label: 'Paris' },
			{ value: 'Europe/Berlin', label: 'Berlin' },
			{ value: 'Europe/Madrid', label: 'Madrid' },
			{ value: 'Europe/Rome', label: 'Rome' },
			{ value: 'Europe/Amsterdam', label: 'Amsterdam' },
			{ value: 'Europe/Brussels', label: 'Brussels' },
			{ value: 'Europe/Zurich', label: 'Zurich' },
			{ value: 'Europe/Vienna', label: 'Vienna' },
			{ value: 'Europe/Stockholm', label: 'Stockholm' },
			{ value: 'Europe/Oslo', label: 'Oslo' },
			{ value: 'Europe/Copenhagen', label: 'Copenhagen' },
			{ value: 'Europe/Helsinki', label: 'Helsinki' },
			{ value: 'Europe/Warsaw', label: 'Warsaw' },
			{ value: 'Europe/Prague', label: 'Prague' },
			{ value: 'Europe/Athens', label: 'Athens' },
			{ value: 'Europe/Istanbul', label: 'Istanbul' },
			{ value: 'Europe/Kyiv', label: 'Kyiv' },
			{ value: 'Europe/Moscow', label: 'Moscow' }
		]
	},
	{
		label: 'Middle East & Africa',
		zones: [
			{ value: 'Asia/Jerusalem', label: 'Jerusalem' },
			{ value: 'Asia/Dubai', label: 'Dubai' },
			{ value: 'Asia/Riyadh', label: 'Riyadh' },
			{ value: 'Africa/Cairo', label: 'Cairo' },
			{ value: 'Africa/Casablanca', label: 'Casablanca' },
			{ value: 'Africa/Lagos', label: 'Lagos' },
			{ value: 'Africa/Nairobi', label: 'Nairobi' },
			{ value: 'Africa/Johannesburg', label: 'Johannesburg' }
		]
	},
	{
		label: 'Asia',
		zones: [
			{ value: 'Asia/Karachi', label: 'Karachi' },
			{ value: 'Asia/Dhaka', label: 'Dhaka' },
			{ value: 'Asia/Kolkata', label: 'Kolkata' },
			{ value: 'Asia/Bangkok', label: 'Bangkok' },
			{ value: 'Asia/Jakarta', label: 'Jakarta' },
			{ value: 'Asia/Kuala_Lumpur', label: 'Kuala Lumpur' },
			{ value: 'Asia/Manila', label: 'Manila' },
			{ value: 'Asia/Singapore', label: 'Singapore' },
			{ value: 'Asia/Hong_Kong', label: 'Hong Kong' },
			{ value: 'Asia/Shanghai', label: 'Shanghai' },
			{ value: 'Asia/Taipei', label: 'Taipei' },
			{ value: 'Asia/Seoul', label: 'Seoul' },
			{ value: 'Asia/Tokyo', label: 'Tokyo' }
		]
	}
] as const;

export const TIME_ZONES: { value: string; label: string }[] = TIME_ZONE_GROUPS.flatMap((group) =>
	group.zones.map((zone) => ({ ...zone }))
);

const CURRENCY_CODES = new Set<string>(CURRENCIES.map((currency) => currency.code));
const REGION_LOCALES = new Set<string>(REGIONS.map((region) => region.locale));
const DATE_FORMAT_VALUES = new Set<string>(DATE_FORMATS.map((format) => format.value));
const TIME_FORMAT_VALUES = new Set<string>(TIME_FORMATS.map((format) => format.value));
const NUMBER_FORMAT_VALUES = new Set<string>(NUMBER_FORMATS.map((format) => format.value));
const WEEK_START_VALUES = new Set<number>(WEEK_STARTS.map((day) => day.value));
const THEME_VALUES = new Set<string>(THEMES.map((theme) => theme.value));
const DENSITY_VALUES = new Set<string>(DENSITIES.map((density) => density.value));

export function isCurrency(value: string): boolean {
	return CURRENCY_CODES.has(value);
}

export function isRegion(value: string): boolean {
	return REGION_LOCALES.has(value);
}

export function isDateFormat(value: string): value is DateFormat {
	return DATE_FORMAT_VALUES.has(value);
}

export function isTimeFormat(value: string): value is TimeFormat {
	return TIME_FORMAT_VALUES.has(value);
}

export function isNumberFormat(value: string): value is NumberFormat {
	return NUMBER_FORMAT_VALUES.has(value);
}

export function isWeekStart(value: number): value is WeekStart {
	return WEEK_START_VALUES.has(value);
}

export function isTheme(value: string): value is Theme {
	return THEME_VALUES.has(value);
}

export function isDensity(value: string): value is Density {
	return DENSITY_VALUES.has(value);
}

/** Accepts any IANA zone Node can format; the picker offers a curated subset. */
export function isTimeZone(value: string): boolean {
	if (!value) return false;
	try {
		new Intl.DateTimeFormat('en-US', { timeZone: value }).format();
		return true;
	} catch {
		return false;
	}
}

export function getRegion(locale: string): RegionOption | undefined {
	return REGIONS.find((region) => region.locale === locale);
}

export function getWeekStartLabel(weekStart: number): string {
	return WEEK_STARTS.find((day) => day.value === weekStart)?.label ?? 'Monday';
}

// A stable date avoids SSR/client mismatches in the live preview.
const PREVIEW_DATE = new Date(2026, 11, 6, 14, 30);
const PREVIEW_AMOUNT = 1234.56;

function pad(value: number): string {
	return String(value).padStart(2, '0');
}

function monthName(locale: string, date: Date): string {
	try {
		return new Intl.DateTimeFormat(locale, { month: 'short' }).format(date);
	} catch {
		return new Intl.DateTimeFormat('en-US', { month: 'short' }).format(date);
	}
}

export function formatDatePreview(format: DateFormat, locale: string, date = PREVIEW_DATE): string {
	const year = date.getFullYear();
	const day = date.getDate();
	const month = monthName(locale, date);

	switch (format) {
		case 'DD/MM/YYYY':
			return `${pad(day)}/${pad(date.getMonth() + 1)}/${year}`;
		case 'MM/DD/YYYY':
			return `${pad(date.getMonth() + 1)}/${pad(day)}/${year}`;
		case 'DD.MM.YYYY':
			return `${pad(day)}.${pad(date.getMonth() + 1)}.${year}`;
		case 'D MMM YYYY':
			return `${day} ${month} ${year}`;
		case 'MMM D, YYYY':
			return `${month} ${day}, ${year}`;
		case 'YYYY-MM-DD':
		default:
			return `${year}-${pad(date.getMonth() + 1)}-${pad(day)}`;
	}
}

export function formatTimePreview(format: TimeFormat, date = PREVIEW_DATE): string {
	const hours = date.getHours();
	const minutes = date.getMinutes();

	if (format === '12h') {
		const hour12 = ((hours + 11) % 12) + 1;
		return `${hour12}:${pad(minutes)} ${hours < 12 ? 'AM' : 'PM'}`;
	}

	return `${pad(hours)}:${pad(minutes)}`;
}

const NUMBER_FORMAT_SEPARATORS: Record<NumberFormat, { group: string; decimal: string }> = {
	'1,234.56': { group: ',', decimal: '.' },
	'1.234,56': { group: '.', decimal: ',' },
	'1 234,56': { group: ' ', decimal: ',' },
	'1 234.56': { group: ' ', decimal: '.' }
};

export function formatNumberPreview(format: NumberFormat, value = PREVIEW_AMOUNT): string {
	const separator = NUMBER_FORMAT_SEPARATORS[format] ?? NUMBER_FORMAT_SEPARATORS['1,234.56'];
	const [whole, fraction] = Math.abs(value).toFixed(2).split('.');
	const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, separator.group);
	return `${value < 0 ? '-' : ''}${grouped}${separator.decimal}${fraction}`;
}

export function currencySymbol(currency: string, locale: string): string {
	try {
		const parts = new Intl.NumberFormat(locale, {
			style: 'currency',
			currency,
			currencyDisplay: 'narrowSymbol'
		}).formatToParts(0);
		return parts.find((part) => part.type === 'currency')?.value ?? currency;
	} catch {
		return currency;
	}
}

export function formatMoneyPreview(
	currency: string,
	locale: string,
	numberFormat: NumberFormat,
	value = PREVIEW_AMOUNT
): string {
	return `${currencySymbol(currency, locale)}${formatNumberPreview(numberFormat, value)}`;
}
