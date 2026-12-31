import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
	worker: {
		name: 'rgd-chat',
		compatibilityDate: '2026-08-04',
		env: {
			API_ORIGIN: bindings.text('https://bot.rgd.chat'),
			VITE_AUTH_URL: bindings.text(
				'https://discord.com/oauth2/authorize?client_id=735101707419123784&response_type=code&redirect_uri=https%3A%2F%2Fbot.rgd.chat%2Fauth%2Fdiscord%2Fcallback&scope=identify'
			),
			VITE_EMBED_URL: bindings.text('https://embed.rgd.chat')
		}
	}
});
