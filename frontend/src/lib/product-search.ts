import { z } from "zod";
import { MAX_PRODUCT_PAGE_SIZE } from "./api-filters";
import type { ProductListFilters } from "./api-types";

const optionalText = (max: number) =>
	z.string().trim().min(1).max(max).optional().catch(undefined);

export const productSearchFormSchema = z.object({
	search: z
		.string()
		.trim()
		.min(1, { error: "Escribe qué producto quieres buscar." })
		.max(80, { error: "La búsqueda no puede superar los 80 caracteres." }),
});

export const productSearchSchema = z.object({
	search: optionalText(80),
	category: optionalText(200),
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
	category: undefined,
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
	if (search.category) {
		filters.category = search.category;
	}
	if (search.ofertas) {
		filters.offers = true;
	}
	if (search.pageSize) {
		filters.pageSize = search.pageSize;
	}

	return filters;
}
