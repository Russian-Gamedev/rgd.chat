import type { Handle } from '@sveltejs/kit/hooks';

import { dev } from '$app/env';

const CSP_DIRECTIVES = [
	"default-src 'self'",
	"base-uri 'self'",
	"form-action 'self'",
	"frame-ancestors 'none'",
	"object-src 'none'",
	"img-src 'self' data: https:",
	"media-src 'self' https://s3.twcstorage.ru",
	"font-src 'self'",
	"style-src 'self' 'unsafe-inline'",
	"script-src 'self' 'unsafe-inline' https://rabbit.damirlut.dev",
	"connect-src 'self' https://rabbit.damirlut.dev https://s3.twcstorage.ru"
];

const BASE_HEADERS: Record<string, string> = {
	'X-Content-Type-Options': 'nosniff',
	'X-Frame-Options': 'DENY',
	'Referrer-Policy': 'strict-origin-when-cross-origin',
	'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()'
};

const HSTS = 'max-age=31536000; includeSubDomains';

function buildSecurityHeaders(isHttps: boolean): Record<string, string> {
	const cspDirectives = [...CSP_DIRECTIVES];

	if (isHttps) {
		cspDirectives.push('upgrade-insecure-requests');
	}

	const headers: Record<string, string> = {
		...BASE_HEADERS,
		'Content-Security-Policy': cspDirectives.join('; ')
	};

	if (isHttps) {
		headers['Strict-Transport-Security'] = HSTS;
	}

	return headers;
}

export const handle: Handle = async ({ event, resolve }) => {
	const response = await resolve(event);

	// Vite dev server needs inline scripts, websockets and plain HTTP, so the
	// production policy is applied only in builds.
	if (dev) {
		return response;
	}

	const headers = buildSecurityHeaders(event.url.protocol === 'https:');
	for (const [name, value] of Object.entries(headers)) {
		response.headers.set(name, value);
	}

	return response;
};
