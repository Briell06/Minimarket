import type {
	NormalizedProductFilters,
	NormalizedProductListFilters,
	ProductFilters,
	ProductListFilters,
} from "./api-types";

export const DEFAULT_PRODUCT_PAGE = 1;
export const DEFAULT_PRODUCT_PAGE_SIZE = 20;
export const MAX_PRODUCT_PAGE_SIZE = 60;
const MAX_PRODUCT_PAGE = 10_000;

function normalizeText(value: string | undefined) {
	const normalized = value?.trim();
	return normalized || undefined;
}

function normalizeInteger(
	value: number | undefined,
	fallback: number,
	min: number,
	max: number,
) {
	if (value === undefined || !Number.isFinite(value)) {
		return fallback;
	}
	return Math.min(Math.max(Math.trunc(value), min), max);
}

function normalizeSessions(session: ProductFilters["session"]) {
	const sessionValues =
		typeof session === "string" ? session.split(",") : (session ?? []);
	const sessions = sessionValues.map((value) => value.trim()).filter(Boolean);

	return sessions.length > 0 ? sessions.join(",") : undefined;
}

export function normalizeProductListFilters(
	filters: ProductListFilters = {},
): NormalizedProductListFilters {
	return {
		search: normalizeText(filters.search),
		size: normalizeText(filters.size),
		color: normalizeText(filters.color),
		session: normalizeSessions(filters.session),
		pageSize: normalizeInteger(
			filters.pageSize,
			DEFAULT_PRODUCT_PAGE_SIZE,
			1,
			MAX_PRODUCT_PAGE_SIZE,
		),
		tier: filters.tier,
		offers: filters.offers ? true : undefined,
	};
}

export function normalizeProductFilters(
	filters: ProductFilters = {},
): NormalizedProductFilters {
	const listFilters = normalizeProductListFilters(filters);
	const page = normalizeInteger(
		filters.page,
		DEFAULT_PRODUCT_PAGE,
		1,
		MAX_PRODUCT_PAGE,
	);

	return {
		...listFilters,
		page,
	};
}

export function productsPath(filters: ProductFilters) {
	const normalized = normalizeProductFilters(filters);
	const params = new URLSearchParams({
		page: String(normalized.page),
		page_size: String(normalized.pageSize),
	});

	for (const key of ["search", "size", "color", "session", "tier"] as const) {
		const value = normalized[key];
		if (value !== undefined) {
			params.set(key, value);
		}
	}
	if (normalized.offers) {
		params.set("offers", "true");
	}

	return `/products?${params.toString()}`;
}
