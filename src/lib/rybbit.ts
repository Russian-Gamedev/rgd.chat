import { onMount } from 'svelte';

import { afterNavigate } from '$app/navigation';

// Public API of the tracker script loaded in src/app.html.
export interface Rybbit {
	pageview: () => void;
	event: (name: string, properties?: Record<string, unknown>) => void;
	identify: (userId: string, traits?: Record<string, unknown>) => void;
	setTraits: (traits: Record<string, unknown>) => void;
	clearUserId: () => void;
	getUserId: () => string | null;
	trackOutbound: (url: string, text?: string, target?: string) => void;
	flag: <T = unknown>(key: string, fallback?: T) => T;
	flagPayload: <T = unknown>(key: string, fallback?: T) => T;
	flags: () => Record<string, unknown>;
	flagPayloads: () => Record<string, unknown>;
	onReady: (callback: (rybbit: Rybbit) => void) => void;
}

declare global {
	interface Window {
		rybbit?: Rybbit;
	}
}

/** Must be called during component initialisation. Returns the current flag value through `onChange`. */
export function watchFeatureFlag(key: string, onChange: (enabled: boolean) => void) {
	const sync = () => onChange(window.rybbit?.flag(key, false) ?? false);

	// Rybbit re-evaluates flags on every client-side navigation.
	afterNavigate(sync);

	onMount(() => {
		const trackerScript = document.querySelector<HTMLScriptElement>('script[data-site-id]');
		const registerSync = () => window.rybbit?.onReady(sync);

		// The deferred tracker may download and execute only after hydration.
		if (!window.rybbit) {
			trackerScript?.addEventListener('load', registerSync);
		} else {
			registerSync();
		}

		return () => trackerScript?.removeEventListener('load', registerSync);
	});
}
