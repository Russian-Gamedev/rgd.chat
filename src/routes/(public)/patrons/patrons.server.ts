import type { Patron, ProfileVisibilityMap } from '#lib/api/api.type';
import type { ServerApi } from '#lib/server/api';
import { hasPublicProfile } from '#lib/utils/profile';

export interface PatronWithProfile extends Patron {
	hasProfile: boolean;
}

export async function loadPatronsWithProfiles(api: ServerApi): Promise<PatronWithProfile[] | null> {
	const patrons = await api.getPatrons().catch(() => null);
	if (!patrons) {
		return null;
	}

	let visibility: ProfileVisibilityMap = {};
	try {
		visibility = await api.getProfilesVisibility(getPatronIds(patrons));
	} catch {
		// Если API видимости недоступен, не показываем ссылки на профили.
	}

	return patrons.map((patron) => ({
		...patron,
		hasProfile: hasPublicProfile(patron.user.id, visibility)
	}));
}

function getPatronIds(patrons: Patron[]): string[] {
	const ids: string[] = [];

	for (const patron of patrons) {
		if (patron.user.id) {
			ids.push(patron.user.id);
		}
	}

	return ids;
}
