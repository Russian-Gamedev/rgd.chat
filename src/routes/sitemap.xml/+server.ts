import type { RequestHandler } from './$types';
import { SITE_URL } from '#lib/site-config';

// Профили пользователей намеренно не попадают в sitemap: публикация личных
// страниц в поиске должна оставаться под контролем самого пользователя.
export const GET: RequestHandler = async () => {
	const routes = ['/', '/patrons', '/videos'];
	const urls = routes.map((route) => `\t<url><loc>${SITE_URL}${route}</loc></url>`).join('\n');

	const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;

	return new Response(body, {
		headers: {
			'Content-Type': 'application/xml'
		}
	});
};
