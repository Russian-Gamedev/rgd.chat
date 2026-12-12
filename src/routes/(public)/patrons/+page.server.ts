import { definePageMetaTags } from 'svelte-meta-tags';

import type { PageServerLoad } from './$types';
import { loadPatronsWithProfiles } from './patrons.server';
import { createServerApi } from '#lib/server/api';

export const load: PageServerLoad = async ({ depends, request, fetch }) => {
	depends('patrons:list');

	const title = 'Донатеры сообщества';
	const description = 'Участники, которые поддерживают Russian Gamedev и помогают сообществу жить.';
	const pageMetaTags = definePageMetaTags({
		title,
		description,
		openGraph: {
			title,
			description
		}
	});

	const api = createServerApi({ request, fetch });
	const [patrons, donations] = await Promise.all([
		loadPatronsWithProfiles(api),
		api.getDonations().catch(() => null)
	]);

	return {
		...pageMetaTags,
		patrons,
		donations
	};
};
