import { fail, redirect } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { userSetting } from '$lib/server/db/schema';
import { getOrCreateUserSetting } from '$lib/server/user-settings';
import type { Actions, PageServerLoad, RequestEvent } from './$types';

const DIGEST_FREQUENCIES = ['off', 'daily', 'weekly'] as const;
type DigestFrequency = (typeof DIGEST_FREQUENCIES)[number];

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

function parseDigestFrequency(value: string): DigestFrequency | null {
	return (DIGEST_FREQUENCIES as readonly string[]).includes(value)
		? (value as DigestFrequency)
		: null;
}

function parsePercent(value: string): number | null {
	if (!/^\d+$/.test(value)) return null;
	const percent = Number.parseInt(value, 10);
	if (percent < 1 || percent > 100) return null;
	return percent;
}

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) {
		throw redirect(302, '/login');
	}

	const settings = await getOrCreateUserSetting(locals.user.id);
	return { settings };
};

export const actions: Actions = {
	updateNotifications: async (event) => {
		const user = requireUser(event);
		const formData = await event.request.formData();

		const digestFrequency = parseDigestFrequency(getString(formData, 'digestFrequency'));
		if (!digestFrequency) {
			return fail(400, {
				action: 'updateNotifications',
				success: false,
				message: 'Choose a valid digest frequency.'
			});
		}

		const notifyAtPercent = parsePercent(getString(formData, 'notifyAtPercent'));
		if (notifyAtPercent === null) {
			return fail(400, {
				action: 'updateNotifications',
				success: false,
				message: 'Enter a warning threshold between 1 and 100.'
			});
		}

		const emailNotifications = formData.get('emailNotifications') === 'on';
		const notifyOverBudget = formData.get('notifyOverBudget') === 'on';

		await db
			.update(userSetting)
			.set({
				emailNotifications,
				digestFrequency,
				notifyOverBudget,
				notifyAtPercent,
				updatedAt: new Date()
			})
			.where(eq(userSetting.userId, user.id));

		return { action: 'updateNotifications', success: true };
	}
};
