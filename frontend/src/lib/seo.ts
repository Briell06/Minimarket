import type { Category, Product, ProductListFilters } from "./api-types";
import { STORE_CURRENCY } from "./format";

export const SITE_NAME = "Boommarket";
export const BRAND_PRIMARY = "#373D20";
export const OG_LOCALE = "es_MX";
export const DEFAULT_SITE_URL = "http://localhost:3000";

export const HOME_TITLE = "Boommarket | Tu mercado, a un mensaje de distancia";
export const HOME_DESCRIPTION =
	"Elige frutas, despensa y lo que falta en casa. Arma tu carrito y confirma tu pedido por WhatsApp en Boommarket.";
export const PRODUCTS_DESCRIPTION =
	"Explora el catálogo de Boommarket: frutas y verduras, panadería, despensa, lácteos, bebidas y limpieza. Arma tu carrito y pide por WhatsApp.";
export const CATEGORIES_TITLE = "Categorías | Boommarket";
export const CATEGORIES_DESCRIPTION =
	"Explora las categorías de Boommarket: frutas y verduras, panadería, despensa, lácteos, bebidas y limpieza. Encuentra lo que necesitas y pide por WhatsApp.";
export const CART_TITLE = "Tu carrito | Boommarket";
export const CART_DESCRIPTION =
	"Revisa los productos de tu carrito y confirma tu pedido por WhatsApp en Boommarket.";

export const DEFAULT_OG_IMAGE_PATH = "/media/seo/og-default.jpg";
export const DEFAULT_OG_IMAGE_ALT =
	"Boommarket: tu mercado, a un mensaje de distancia";

export interface SeoImage {
	url: string;
	alt: string;
}

export interface PageSeoOptions {
	title: string;
	description: string;
	path?: string;
	image?: SeoImage;
	type?: "website" | "product";
	noindex?: boolean;
	nofollow?: boolean;
	jsonLd?: Record<string, unknown>;
	links?: Array<Record<string, string>>;
}

export interface SeoHead {
	meta: Array<Record<string, unknown>>;
	links: Array<Record<string, string>>;
}

function configuredSiteUrl() {
	const configured = import.meta.env.VITE_SITE_URL;
	if (typeof configured === "string" && configured.trim()) {
		return configured.trim().replace(/\/+$/, "");
	}
	return undefined;
}

export function getSiteUrl() {
	return configuredSiteUrl() ?? DEFAULT_SITE_URL;
}

export function getRequestSiteUrl(request: Request) {
	return configuredSiteUrl() ?? new URL(request.url).origin.replace(/\/+$/, "");
}

export function absoluteUrl(value: string, baseUrl = getSiteUrl()) {
	if (/^https?:\/\//i.test(value)) {
		return value;
	}
	const pathname = value.startsWith("/") ? value : `/${value}`;
	return `${baseUrl.replace(/\/+$/, "")}${pathname}`;
}

export function truncateText(value: string, maxLength = 160) {
	const normalized = value.replace(/\s+/g, " ").trim();
	if (normalized.length <= maxLength) {
		return normalized;
	}
	const clipped = normalized.slice(0, maxLength - 1);
	const lastSpace = clipped.lastIndexOf(" ");
	const safe =
		lastSpace > maxLength * 0.6 ? clipped.slice(0, lastSpace) : clipped;
	return `${safe.trimEnd()}…`;
}

export function productPath(id: string) {
	return `/producto/${encodeURIComponent(id)}`;
}

export function categoryCatalogPath(slug: string) {
	return `/productos?category=${encodeURIComponent(slug)}`;
}

export function offersCatalogPath() {
	return "/productos?ofertas=true";
}

export function buildPageHead(options: PageSeoOptions): SeoHead {
	const image = options.image ?? {
		url: DEFAULT_OG_IMAGE_PATH,
		alt: DEFAULT_OG_IMAGE_ALT,
	};
	const imageUrl = absoluteUrl(image.url);
	const canonicalUrl = options.path ? absoluteUrl(options.path) : undefined;
	const robots = options.noindex
		? options.nofollow
			? "noindex, nofollow"
			: "noindex, follow"
		: options.nofollow
			? "index, nofollow"
			: "index, follow";
	const description = truncateText(options.description);

	const meta: Array<Record<string, unknown>> = [
		{ title: options.title },
		{ name: "description", content: description },
		{ name: "robots", content: robots },
		{ property: "og:title", content: options.title },
		{ property: "og:description", content: description },
		{ property: "og:type", content: options.type ?? "website" },
		{ property: "og:site_name", content: SITE_NAME },
		{ property: "og:locale", content: OG_LOCALE },
		{ property: "og:image", content: imageUrl },
		{ property: "og:image:alt", content: image.alt },
		{ name: "twitter:card", content: "summary_large_image" },
		{ name: "twitter:title", content: options.title },
		{ name: "twitter:description", content: description },
		{ name: "twitter:image", content: imageUrl },
		{ name: "twitter:image:alt", content: image.alt },
	];

	if (canonicalUrl) {
		meta.push({ property: "og:url", content: canonicalUrl });
	}
	if (options.jsonLd) {
		meta.push({ "script:ld+json": options.jsonLd });
	}

	const links: Array<Record<string, string>> = [];
	if (canonicalUrl) {
		links.push({ rel: "canonical", href: canonicalUrl });
	}
	if (options.links) {
		links.push(...options.links);
	}

	return { meta, links };
}

export function createRootHead(appCss: string): SeoHead {
	const base = buildPageHead({
		title: HOME_TITLE,
		description: HOME_DESCRIPTION,
	});

	return {
		meta: [
			{ charSet: "utf-8" },
			{
				name: "viewport",
				content: "width=device-width, initial-scale=1",
			},
			{ name: "theme-color", content: BRAND_PRIMARY },
			{ name: "application-name", content: SITE_NAME },
			...base.meta,
		],
		links: [
			{ rel: "stylesheet", href: appCss },
			{ rel: "icon", href: "/favicon.ico", sizes: "32x32" },
			{ rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
			{
				rel: "apple-touch-icon",
				href: "/apple-touch-icon.png",
				sizes: "180x180",
			},
			{ rel: "manifest", href: "/site.webmanifest" },
			{ rel: "preconnect", href: "https://fonts.googleapis.com" },
			{
				rel: "preconnect",
				href: "https://fonts.gstatic.com",
				crossOrigin: "anonymous",
			},
		],
	};
}

type JsonLdNode = Record<string, unknown>;

function jsonLdGraph(nodes: JsonLdNode[]) {
	return {
		"@context": "https://schema.org",
		"@graph": nodes,
	};
}

function websiteId() {
	return `${getSiteUrl()}/#website`;
}

function organizationId() {
	return `${getSiteUrl()}/#organization`;
}

function websiteNode(): JsonLdNode {
	return {
		"@type": "WebSite",
		"@id": websiteId(),
		url: getSiteUrl(),
		name: SITE_NAME,
		description: HOME_DESCRIPTION,
		inLanguage: "es",
		publisher: { "@id": organizationId() },
		potentialAction: {
			"@type": "SearchAction",
			target: {
				"@type": "EntryPoint",
				urlTemplate: `${absoluteUrl("/productos")}?search={search_term_string}`,
			},
			"query-input": "required name=search_term_string",
		},
	};
}

function onlineStoreNode(): JsonLdNode {
	return {
		"@type": "OnlineStore",
		"@id": organizationId(),
		name: SITE_NAME,
		url: getSiteUrl(),
		logo: absoluteUrl("/icon-512.png"),
		image: absoluteUrl(DEFAULT_OG_IMAGE_PATH),
		description: HOME_DESCRIPTION,
	};
}

function breadcrumbsNode(
	items: Array<{ name: string; path: string }>,
): JsonLdNode {
	return {
		"@type": "BreadcrumbList",
		itemListElement: items.map((item, index) => ({
			"@type": "ListItem",
			position: index + 1,
			name: item.name,
			item: absoluteUrl(item.path),
		})),
	};
}

function collectionGraph({
	name,
	description,
	path,
	breadcrumbs,
	items,
}: {
	name: string;
	description: string;
	path: string;
	breadcrumbs: Array<{ name: string; path: string }>;
	items: Array<{ name: string; path: string }>;
}): Record<string, unknown> {
	const url = absoluteUrl(path);
	const collectionId = `${url}#collection`;
	const itemListId = `${url}#items`;
	const nodes: JsonLdNode[] = [
		breadcrumbsNode(breadcrumbs),
		{
			"@type": "CollectionPage",
			"@id": collectionId,
			name,
			description,
			url,
			inLanguage: "es",
			isPartOf: { "@id": websiteId() },
			...(items.length > 0 ? { mainEntity: { "@id": itemListId } } : {}),
		},
	];

	if (items.length > 0) {
		nodes.push({
			"@type": "ItemList",
			"@id": itemListId,
			itemListElement: items.map((item, index) => ({
				"@type": "ListItem",
				position: index + 1,
				name: item.name,
				url: absoluteUrl(item.path),
			})),
		});
	}

	return jsonLdGraph(nodes);
}

export function homePageHead(): SeoHead {
	return buildPageHead({
		title: HOME_TITLE,
		description: HOME_DESCRIPTION,
		path: "/",
		jsonLd: jsonLdGraph([onlineStoreNode(), websiteNode()]),
	});
}

export interface ProductListHeadData {
	filters: ProductListFilters;
	category: Category | null;
	items: Array<{ id: string; name: string }>;
}

export function productsPageHead({
	filters,
	category,
	items,
}: ProductListHeadData): SeoHead {
	const search = filters.search?.trim();
	const categorySlug = filters.category?.trim();
	const offers = Boolean(filters.offers);
	const hasSearch = Boolean(search);
	const hasInvalidCategory = Boolean(categorySlug && !category);
	const noindex = hasSearch || hasInvalidCategory;

	let title = `Productos | ${SITE_NAME}`;
	let pageName = "Productos";
	let description = PRODUCTS_DESCRIPTION;
	let breadcrumbs: Array<{ name: string; path: string }> = [
		{ name: "Inicio", path: "/" },
		{ name: "Productos", path: "/productos" },
	];

	const canonicalParams = new URLSearchParams();
	if (category && !hasSearch) {
		canonicalParams.set("category", category.slug);
	}
	if (offers && !hasSearch) {
		canonicalParams.set("ofertas", "true");
	}
	const canonicalPath =
		canonicalParams.size > 0
			? `/productos?${canonicalParams.toString()}`
			: "/productos";

	if (hasSearch) {
		title = `Búsqueda: “${search}” | ${SITE_NAME}`;
		description = `Resultados de búsqueda para “${search}” en el catálogo de ${SITE_NAME}.`;
	} else if (offers && category) {
		pageName = `Ofertas en ${category.name}`;
		title = `Ofertas en ${category.name} | ${SITE_NAME}`;
		description = category.description
			? `Ofertas y descuentos en ${category.name}. ${category.description}`
			: `Ofertas y descuentos en ${category.name}. Aprovecha precios especiales en ${SITE_NAME} y pide por WhatsApp.`;
		breadcrumbs = [
			{ name: "Inicio", path: "/" },
			{ name: "Productos", path: "/productos" },
			{ name: category.name, path: categoryCatalogPath(category.slug) },
			{ name: "Ofertas", path: canonicalPath },
		];
	} else if (offers) {
		pageName = "Ofertas";
		title = `Ofertas de la semana | ${SITE_NAME}`;
		description =
			"Descubre productos con descuento por tiempo limitado en Boommarket. Aprovecha ofertas en despensa, frescos y hogar y pide por WhatsApp.";
		breadcrumbs = [
			{ name: "Inicio", path: "/" },
			{ name: "Productos", path: "/productos" },
			{ name: "Ofertas", path: offersCatalogPath() },
		];
	} else if (category) {
		pageName = category.name;
		title = `${category.name} | ${SITE_NAME}`;
		description = category.description
			? `${category.description} Explora ${category.name} en ${SITE_NAME} y pide por WhatsApp.`
			: `Explora ${category.name} en ${SITE_NAME} y arma tu pedido por WhatsApp.`;
		breadcrumbs = [
			{ name: "Inicio", path: "/" },
			{ name: "Productos", path: "/productos" },
			{ name: category.name, path: categoryCatalogPath(category.slug) },
		];
	}

	const itemList = items.map((item) => ({
		name: item.name,
		path: productPath(item.id),
	}));
	const jsonLd = noindex
		? undefined
		: collectionGraph({
				name: pageName,
				description,
				path: canonicalPath,
				breadcrumbs,
				items: itemList,
			});

	return buildPageHead({
		title,
		description,
		path: canonicalPath,
		noindex,
		jsonLd,
	});
}

export function productPageHead(product: Product): SeoHead {
	const path = productPath(product.id);
	const firstImage = product.images[0];
	const description = product.description.trim()
		? product.description
		: `Compra ${product.name} en ${SITE_NAME} y confirma tu pedido por WhatsApp.`;
	const productUrl = absoluteUrl(path);
	const images = product.images.map((image) => absoluteUrl(image.url));
	const productNode: JsonLdNode = {
		"@type": "Product",
		"@id": `${productUrl}#product`,
		name: product.name,
		description,
		image: images.length > 0 ? images : [absoluteUrl(DEFAULT_OG_IMAGE_PATH)],
		sku: product.id,
		productID: product.id,
		url: productUrl,
		offers: {
			"@type": "Offer",
			url: productUrl,
			priceCurrency: STORE_CURRENCY,
			price: product.basePrice.toFixed(2),
			availability: "https://schema.org/InStock",
			itemCondition: "https://schema.org/NewCondition",
			seller: {
				"@type": "Organization",
				name: SITE_NAME,
				url: getSiteUrl(),
			},
		},
	};

	return buildPageHead({
		title: `${product.name} | ${SITE_NAME}`,
		description,
		path,
		type: "product",
		image: {
			url: firstImage?.url ?? DEFAULT_OG_IMAGE_PATH,
			alt: firstImage?.altText.trim() || product.name,
		},
		jsonLd: jsonLdGraph([
			breadcrumbsNode([
				{ name: "Inicio", path: "/" },
				{ name: "Productos", path: "/productos" },
				{ name: product.name, path },
			]),
			productNode,
		]),
	});
}

export function productNotFoundHead(): SeoHead {
	return buildPageHead({
		title: `Producto no encontrado | ${SITE_NAME}`,
		description:
			"El producto que buscas no está disponible o cambió de enlace. Explora el catálogo de Boommarket.",
		noindex: true,
	});
}

export function categoriesPageHead(categories: Category[]): SeoHead {
	const names = categories.map((category) => category.name);
	const description =
		names.length > 0
			? `Explora ${names.slice(0, 4).join(", ")} y más en ${SITE_NAME}. Encuentra lo que necesitas y pide por WhatsApp.`
			: CATEGORIES_DESCRIPTION;
	const items = categories.map((category) => ({
		name: category.name,
		path: categoryCatalogPath(category.slug),
	}));

	return buildPageHead({
		title: CATEGORIES_TITLE,
		description,
		path: "/categorias",
		jsonLd: collectionGraph({
			name: "Categorías",
			description,
			path: "/categorias",
			breadcrumbs: [
				{ name: "Inicio", path: "/" },
				{ name: "Categorías", path: "/categorias" },
			],
			items,
		}),
	});
}

export function cartPageHead(): SeoHead {
	return buildPageHead({
		title: CART_TITLE,
		description: CART_DESCRIPTION,
		noindex: true,
	});
}
