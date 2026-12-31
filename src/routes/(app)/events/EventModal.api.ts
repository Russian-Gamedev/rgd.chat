import { invalidate } from '$app/navigation';

import { createApi } from '#lib/api/api';
import type { GuildEventName, UpdateEventPayload } from '#lib/api/api.type';

async function invalidateAfterWrite() {
	await invalidate('events:list');
	await invalidate('auth:me');
}

export async function addEvent(event: GuildEventName, message: string, attachments: string[]) {
	const api = createApi({ fetch });
	const result = await api.addEvent(
		event,
		message,
		attachments.length > 0 ? attachments : undefined
	);
	await invalidateAfterWrite();
	return result;
}

export async function updateEvent(id: string, payload: UpdateEventPayload) {
	const api = createApi({ fetch });
	const result = await api.updateEvent(id, payload);
	await invalidateAfterWrite();
	return result;
}
