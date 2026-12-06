import { fail, redirect } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { userSetting } from '$lib/server/db/schema';
import { getOrCreateUserSetting } from '$lib/server/user-settings';
import {
	isCurrency,
	isDateFormat,
	isDensity,
	isNumberFormat,
	isRegion,
	isTheme,
	isTimeFormat,
	isTimeZone,
	isWeekStart
} from '$lib/settings/localisation';
import type { Actions, PageServerLoad, RequestEvent } from './$types';

function requireUser(event: RequestEvent) {
	if (!event.locals.user) {
		throw redirect(302, '/login');
	}
	return event.locals.user;
}

function getString(formData: FormData, key: string): string {
	const value = formData.get(key);
	return typeof value === 'string' ? value : '';
}

function failValidation(message: string) {
	return fail(400, { action: 'updateLocalisation', success: false, message });
}

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) {
		throw redirect(302, '/login');
	}

	const settings = await getOrCreateUserSetting(locals.user.id);
	return { settings };
};

export const actions: Actions = {
	updateLocalisation: async (event) => {
		const user = requireUser(event);
		const formData = await event.request.formData();

		const currency = getString(formData, 'currency');
		if (!isCurrency(currency)) {
			return failValidation('Choose a supported currency.');
		}

		const locale = getString(formData, 'locale');
		if (!isRegion(locale)) {
			return failValidation('Choose a supported region.');
		}

		const timeZone = getString(formData, 'timeZone');
		if (!isTimeZone(timeZone)) {
			return failValidation('Choose a valid time zone.');
		}

		const dateFormat = getString(formData, 'dateFormat');
		if (!isDateFormat(dateFormat)) {
			return failValidation('Choose a valid date format.');
		}

		const timeFormat = getString(formData, 'timeFormat');
		if (!isTimeFormat(timeFormat)) {
			return failValidation('Choose a valid time format.');
		}

		const numberFormat = getString(formData, 'numberFormat');
		if (!isNumberFormat(numberFormat)) {
			return failValidation('Choose a valid number format.');
		}

		const weekStartRaw = getString(formData, 'weekStart');
		if (!/^\d$/.test(weekStartRaw)) {
			return failValidation('Choose a valid first day of the week.');
		}
		const weekStart = Number.parseInt(weekStartRaw, 10);
		if (!isWeekStart(weekStart)) {
			return failValidation('Choose a valid first day of the week.');
		}

		const theme = getString(formData, 'theme');
		if (!isTheme(theme)) {
			return failValidation('Choose a valid theme.');
		}

		const density = getString(formData, 'density');
		if (!isDensity(density)) {
			return failValidation('Choose a valid display density.');
		}

		await db
			.update(userSetting)
			.set({
				currency,
				locale,
				timeZone,
				dateFormat,
				timeFormat,
				numberFormat,
				weekStart,
				theme,
				density,
				updatedAt: new Date()
			})
			.where(eq(userSetting.userId, user.id));

		return { action: 'updateLocalisation', success: true };
	}
};
