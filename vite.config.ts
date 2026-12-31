import { sveltekit } from '@sveltejs/kit/vite';
import { mdsvex } from 'mdsvex';
import { defineConfig } from 'vite';

import adapter from '@sveltejs/adapter-cloudflare';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

export default defineConfig({
	plugins: [
		// mdsvex 1.x is a Vite plugin, not a Svelte preprocessor — it must run before sveltekit.
		mdsvex({ extensions: ['.svx'] }),
		sveltekit({
			preprocess: vitePreprocess(),
			adapter: adapter()
		})
	],
	server: {
		host: '0.0.0.0',
		port: 5173,
		allowedHosts: true,
		strictPort: true
	}
});
