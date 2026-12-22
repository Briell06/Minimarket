import { z } from "zod";
import { MAX_PRODUCT_PAGE_SIZE } from "./api-filters";
import type { ProductListFilters } from "./api-types";
import { productTierSchema } from "./api-types";

const optionalText = (max: number) =>
	z.string().trim().min(1).max(max).optional().catch(undefined);

export const productSearchSchema = z.object({
	search: optionalText(80),
	size: optionalText(30),
	color: optionalText(30),
	session: optionalText(200),
	tier: productTierSchema.optional().catch(undefined),
	ofertas: z.boolean().optional().catch(undefined),
	pageSize: z
		.number()
		.int()
		.min(1)
		.max(MAX_PRODUCT_PAGE_SIZE)
		.optional()
		.catch(undefined),
});

export type ProductSearch = z.infer<typeof productSearchSchema>;

export const emptyProductSearch: ProductSearch = {
	search: undefined,
	size: undefined,
	color: undefined,
	session: undefined,
	tier: undefined,
	ofertas: undefined,
	pageSize: undefined,
};

export function productFiltersFromSearch(
	search: ProductSearch,
): ProductListFilters {
	const filters: ProductListFilters = {};

	if (search.search) {
		filters.search = search.search;
	}
	if (search.size) {
		filters.size = search.size;
	}
	if (search.color) {
		filters.color = search.color;
	}
	if (search.session) {
		filters.session = search.session;
	}
	if (search.tier) {
		filters.tier = search.tier;
	}
	if (search.ofertas) {
		filters.offers = true;
	}
	if (search.pageSize) {
		filters.pageSize = search.pageSize;
	}

	return filters;
}
