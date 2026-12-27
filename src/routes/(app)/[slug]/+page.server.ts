import { definePageMetaTags } from 'svelte-meta-tags';

import { error } from '@sveltejs/kit';

import type { PageServerLoad } from './$types';
import type { User } from '#lib/api/api.type';
import { buildProfileEmbed } from '#lib/discord/component-embed';
import { createServerApi, type ServerApi } from '#lib/server/api';
import { SITE_URL } from '#lib/site-config';
import { getProfileRobotsDirective, isOwnProfile, isValidProfileSlug } from '#lib/utils/profile';

async function loadPublicProfile(api: ServerApi, slug: string): Promise<User> {
	try {
		return await api.getUser(slug);
	} catch {
		throw error(404, 'Пользователь не найден');
	}
}

export const load: PageServerLoad = async ({ params, depends, parent, request, fetch }) => {
	depends('user:profile');

	if (!isValidProfileSlug(params.slug)) {
		throw error(404, 'Пользователь не найден');
	}

	const { auth } = await parent();
	const currentUser = auth;

	const api = createServerApi({ request, fetch });

	let user = auth;
	if (!user || !isOwnProfile(user, params.slug)) {
		user = await loadPublicProfile(api, params.slug);
	}

	const activity = await api.getUserActivity(user.id).catch(() => null);

	const title = user.nickname ?? user.username;
	const description = user.about ?? `Профиль пользователя ${title}`;
	const pageMetaTags = definePageMetaTags({
		title,
		description,
		robots: getProfileRobotsDirective(user),
		openGraph: {
			title,
			description,
			images: [
				{
					url: `${import.meta.env.VITE_EMBED_URL}/users/${user.username}/card`,
					width: 1200,
					height: 152
				}
			]
		},
		twitter: {
			cardType: 'summary_large_image',
			image: `${import.meta.env.VITE_EMBED_URL}/users/${user.username}/card`
		}
	});

	return {
		...pageMetaTags,
		discordEmbed: buildProfileEmbed({
			user,
			activity,
			url: new URL(`/${user.username}`, SITE_URL).href
		}),
		user,
		currentUser,
		activity
	};
};
