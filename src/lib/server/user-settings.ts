import { eq } from 'drizzle-orm';
import { db } from './db';
import { userSetting } from './db/schema';

export type UserSettingRow = typeof userSetting.$inferSelect;

export const DEFAULT_USER_SETTING = {
	currency: 'USD',
	locale: 'en-US',
	timeZone: 'UTC',
	dateFormat: 'YYYY-MM-DD',
	timeFormat: '24h',
	numberFormat: '1,234.56',
	weekStart: 1,
	theme: 'system',
	density: 'comfortable',
	emailNotifications: true,
	digestFrequency: 'weekly',
	notifyOverBudget: true,
	notifyAtPercent: 80
} as const;

/**
 * Returns the user's settings row, creating it with defaults on first visit.
 * `onConflictDoNothing` keeps this safe under concurrent requests.
 */
export async function getOrCreateUserSetting(userId: string): Promise<UserSettingRow> {
	await db
		.insert(userSetting)
		.values({ userId, ...DEFAULT_USER_SETTING })
		.onConflictDoNothing({ target: userSetting.userId });

	const [row] = await db
		.select()
		.from(userSetting)
		.where(eq(userSetting.userId, userId))
		.limit(1);

	if (!row) {
		throw new Error(`Failed to load user settings for ${userId}`);
	}

	return row;
}
