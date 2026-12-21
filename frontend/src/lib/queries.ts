import {
	queryOptions,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { normalizeProductFilters } from "./api-filters";
import type { CreateOrderInput, ProductFilters } from "./api-types";
import {
	createOrder,
	getHealth,
	getPremiumProducts,
	getProduct,
	getProducts,
	getSessions,
} from "./server-functions";

export const API_CACHE_TIME_MS = 30 * 60 * 1000;

type ServerFnCaller<T> = T extends (...args: infer Args) => infer Result
	? (...args: Args) => Result
	: never;

const cacheOptions = {
	staleTime: API_CACHE_TIME_MS,
	gcTime: API_CACHE_TIME_MS,
} as const;

const catalogKey = ["api", "catalog"] as const;
const adminKey = ["api", "admin"] as const;

export const apiQueryKeys = {
	health: ["api", "health"] as const,
	catalog: {
		all: catalogKey,
		products: (filters: ProductFilters = {}) =>
			[...catalogKey, "products", normalizeProductFilters(filters)] as const,
		product: (id: string) => [...catalogKey, "product", id] as const,
		sessions: [...catalogKey, "sessions"] as const,
		premium: [...catalogKey, "premium"] as const,
	},
	admin: {
		all: adminKey,
		products: [...adminKey, "products"] as const,
		sessions: [...adminKey, "sessions"] as const,
		orders: [...adminKey, "orders"] as const,
	},
};

export function healthQueryOptions(
	fetchHealth: ServerFnCaller<typeof getHealth> = getHealth,
) {
	return queryOptions({
		queryKey: apiQueryKeys.health,
		queryFn: ({ signal }) => fetchHealth({ signal }),
		...cacheOptions,
	});
}

export function productsQueryOptions(
	filters: ProductFilters = {},
	fetchProducts: ServerFnCaller<typeof getProducts> = getProducts,
) {
	const normalizedFilters = normalizeProductFilters(filters);
	return queryOptions({
		queryKey: apiQueryKeys.catalog.products(normalizedFilters),
		queryFn: ({ signal }) => fetchProducts({ data: normalizedFilters, signal }),
		...cacheOptions,
	});
}

export function productQueryOptions(
	id: string,
	fetchProduct: ServerFnCaller<typeof getProduct> = getProduct,
) {
	return queryOptions({
		queryKey: apiQueryKeys.catalog.product(id),
		queryFn: ({ signal }) => fetchProduct({ data: { id }, signal }),
		...cacheOptions,
	});
}

export function sessionsQueryOptions(
	fetchSessions: ServerFnCaller<typeof getSessions> = getSessions,
) {
	return queryOptions({
		queryKey: apiQueryKeys.catalog.sessions,
		queryFn: ({ signal }) => fetchSessions({ signal }),
		...cacheOptions,
	});
}

export function premiumProductsQueryOptions(
	fetchPremium: ServerFnCaller<typeof getPremiumProducts> = getPremiumProducts,
) {
	return queryOptions({
		queryKey: apiQueryKeys.catalog.premium,
		queryFn: ({ signal }) => fetchPremium({ signal }),
		...cacheOptions,
	});
}

export function useHealth() {
	const fetchHealth = useServerFn(getHealth);
	return useQuery(healthQueryOptions(fetchHealth));
}

export function useProducts(filters: ProductFilters = {}) {
	const fetchProducts = useServerFn(getProducts);
	return useQuery(productsQueryOptions(filters, fetchProducts));
}

export function useProduct(id: string, enabled = true) {
	const fetchProduct = useServerFn(getProduct);
	return useQuery({
		...productQueryOptions(id, fetchProduct),
		enabled: enabled && id.trim().length > 0,
	});
}

export function useSessions() {
	const fetchSessions = useServerFn(getSessions);
	return useQuery(sessionsQueryOptions(fetchSessions));
}

export function usePremiumProducts() {
	const fetchPremium = useServerFn(getPremiumProducts);
	return useQuery(premiumProductsQueryOptions(fetchPremium));
}

export function useCreateOrder() {
	const queryClient = useQueryClient();
	const submitOrder = useServerFn(createOrder);
	return useMutation({
		mutationFn: (input: CreateOrderInput) => submitOrder({ data: input }),
		onSuccess: () =>
			queryClient.invalidateQueries({
				queryKey: apiQueryKeys.admin.orders,
			}),
	});
}
