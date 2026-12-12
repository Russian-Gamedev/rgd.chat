import type { ProfileVisibilityMap, User } from '#lib/api/api.type';

type ProfileIdentity = Pick<User, 'id' | 'username'>;
type ProfileId = Pick<User, 'id'>;
type ProfilePrivacy = Pick<User, 'profilePublic'>;

export function isOwnProfile(user: ProfileIdentity | null | undefined, slug: string): boolean {
	if (!user) {
		return false;
	}

	const matchesId = user.id === slug;
	const matchesUsername = user.username.toLowerCase() === slug.toLowerCase();

	return matchesId || matchesUsername;
}

export function isSameProfile(
	left: ProfileId | null | undefined,
	right: ProfileId | null | undefined
): boolean {
	if (!left || !right) {
		return false;
	}

	return left.id === right.id;
}

export function isProfilePublic(user: ProfilePrivacy | null | undefined): boolean {
	if (!user) {
		return false;
	}

	return user.profilePublic !== false;
}

export function getProfileRobotsDirective(user: ProfilePrivacy) {
	if (isProfilePublic(user)) {
		return 'index,follow';
	}

	return 'noindex,nofollow';
}

export function hasPublicProfile(
	userId: string | undefined,
	visibility: ProfileVisibilityMap
): boolean {
	if (!userId) {
		return false;
	}

	return visibility[userId] === true;
}
