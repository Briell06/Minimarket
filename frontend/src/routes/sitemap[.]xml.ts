import { createFileRoute } from "@tanstack/react-router";
import { api } from "#/lib/api";
import { MAX_PRODUCT_PAGE_SIZE } from "#/lib/api-filters";
import type { Category, Product } from "#/lib/api-types";
import {
	categoryCatalogPath,
	getRequestSiteUrl,
	offersCatalogPath,
	productPath,
} from "#/lib/seo";

const XML_ENTITIES: Record<string, string> = {
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
	'"': "&quot;",
	"'": "&apos;",
};

function escapeXml(value: string) {
	return value.replace(
		/[&<>"']/g,
		(character) => XML_ENTITIES[character] ?? character,
	);
}

function newestDate(values: string[]) {
	let newest: number | undefined;
	for (const value of values) {
		const timestamp = new Date(value).getTime();
		if (Number.isNaN(timestamp)) {
			continue;
		}
		if (newest === undefined || timestamp > newest) {
			newest = timestamp;
		}
	}
	return newest === undefined ? undefined : new Date(newest).toISOString();
}

interface SitemapEntry {
	loc: string;
	lastmod?: string;
	changefreq?: string;
	priority?: string;
}

function renderEntry(entry: SitemapEntry) {
	const tags = [`<loc>${escapeXml(entry.loc)}</loc>`];
	if (entry.lastmod) {
		tags.push(`<lastmod>${escapeXml(entry.lastmod)}</lastmod>`);
	}
	if (entry.changefreq) {
		tags.push(`<changefreq>${entry.changefreq}</changefreq>`);
	}
	if (entry.priority) {
		tags.push(`<priority>${entry.priority}</priority>`);
	}
	return `  <url>${tags.join("")}</url>`;
}

async function loadProducts(): Promise<Product[]> {
	const products: Product[] = [];
	const maxPages = 200;
	for (let page = 1; page <= maxPages; page += 1) {
		const response = await api.products({
			page,
			pageSize: MAX_PRODUCT_PAGE_SIZE,
		});
		products.push(...response.items);
		if (!response.hasMore) {
			break;
		}
	}
	return products;
}

export const Route = createFileRoute("/sitemap.xml")({
	server: {
		handlers: {
			GET: async ({ request }) => {
				const siteUrl = getRequestSiteUrl(request);
				let products: Product[] = [];
				let categories: Category[] = [];
				let failed = false;

				try {
					[categories, products] = await Promise.all([
						api.categories(),
						loadProducts(),
					]);
				} catch (error) {
					failed = true;
					console.error("No se pudo generar el sitemap completo.", error);
				}

				const productDates = products.map((product) => product.updatedAt);
				const categoryDates = categories.map((category) => category.updatedAt);
				const catalogLastmod = newestDate([...productDates, ...categoryDates]);
				const productsLastmod = newestDate(productDates);
				const categoriesLastmod = newestDate(categoryDates);
				const hasOffers = products.some(
					(product) =>
						product.originalPrice !== undefined &&
						product.originalPrice > product.basePrice,
				);

				const entries: SitemapEntry[] = [
					{
						loc: `${siteUrl}/`,
						lastmod: catalogLastmod,
						changefreq: "daily",
						priority: "1.0",
					},
					{
						loc: `${siteUrl}/productos`,
						lastmod: productsLastmod,
						changefreq: "daily",
						priority: "0.9",
					},
				];

				if (hasOffers) {
					entries.push({
						loc: `${siteUrl}${offersCatalogPath()}`,
						lastmod: productsLastmod,
						changefreq: "daily",
						priority: "0.8",
					});
				}

				entries.push({
					loc: `${siteUrl}/categorias`,
					lastmod: categoriesLastmod,
					changefreq: "weekly",
					priority: "0.8",
				});

				for (const category of categories) {
					if (category.productCount > 0) {
						entries.push({
							loc: `${siteUrl}${categoryCatalogPath(category.slug)}`,
							lastmod: category.updatedAt,
							changefreq: "weekly",
							priority: "0.7",
						});
					}
				}

				for (const product of products) {
					entries.push({
						loc: `${siteUrl}${productPath(product.id)}`,
						lastmod: product.updatedAt,
						changefreq: "weekly",
						priority: "0.6",
					});
				}

				const xml = [
					'<?xml version="1.0" encoding="UTF-8"?>',
					'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
					...entries.map(renderEntry),
					"</urlset>",
					"",
				].join("\n");

				return new Response(xml, {
					headers: {
						"Content-Type": "application/xml; charset=utf-8",
						"Cache-Control": failed
							? "public, max-age=300"
							: "public, max-age=3600, stale-while-revalidate=86400",
					},
				});
			},
		},
	},
});
