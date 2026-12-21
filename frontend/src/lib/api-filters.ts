import type { NormalizedProductFilters, ProductFilters } from "./api-types";

const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 24;

function normalizeText(value: string | undefined) {
	const normalized = value?.trim();
	return normalized || undefined;
}

export function normalizeProductFilters(
	filters: ProductFilters = {},
): NormalizedProductFilters {
	const sessionValues =
		typeof filters.session === "string"
			? filters.session.split(",")
			: (filters.session ?? []);
	const sessions = sessionValues
		.map((session) => session.trim())
		.filter(Boolean);

	return {
		search: normalizeText(filters.search),
		size: normalizeText(filters.size),
		color: normalizeText(filters.color),
		session: sessions.length > 0 ? sessions.join(",") : undefined,
		page: filters.page ?? DEFAULT_PAGE,
		pageSize: filters.pageSize ?? DEFAULT_PAGE_SIZE,
		tier: filters.tier,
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

	return `/products?${params.toString()}`;
}
