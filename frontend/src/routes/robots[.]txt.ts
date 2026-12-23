import { createFileRoute } from "@tanstack/react-router";
import { getRequestSiteUrl } from "#/lib/seo";

export const Route = createFileRoute("/robots.txt")({
	server: {
		handlers: {
			GET: async ({ request }) => {
				const siteUrl = getRequestSiteUrl(request);
				const body = [
					"User-agent: *",
					"Allow: /",
					"Disallow: /carrito",
					"Disallow: /admin",
					"",
					`Sitemap: ${siteUrl}/sitemap.xml`,
					"",
				].join("\n");

				return new Response(body, {
					headers: {
						"Content-Type": "text/plain; charset=utf-8",
						"Cache-Control": "public, max-age=3600",
					},
				});
			},
		},
	},
});
