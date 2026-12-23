import {
	type InfiniteData,
	infiniteQueryOptions,
	keepPreviousData,
	type QueryClient,
	queryOptions,
	useInfiniteQuery,
	useMutation,
	useQuery,
	useQueryClient,
	useSuspenseInfiniteQuery,
	useSuspenseQuery,
} from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { normalizeProductListFilters } from "./api-filters";
import type {
	CategoryInput,
	CreateOrderInput,
	OrderStatus,
	Product,
	ProductFilters,
	ProductInput,
	ProductListResponse,
} from "./api-types";
import {
	createCategory,
	createOrder,
	createProduct,
	deleteCategory,
	deleteOrder,
	deleteProduct,
	deleteProductImage,
	generateImageThumbnails,
	getAdminCategories,
	getAdminOrders,
	getAdminProducts,
	getCategories,
	getExchangeRate,
	getFeaturedCategories,
	getHealth,
	getImageReprocessStatus,
	getProduct,
	getProducts,
	loginAdmin,
	logoutAdmin,
	reorderProductImages,
	setExchangeRate,
	setProductCategory,
	startImageReprocess,
	updateCategory,
	updateOrderStatus,
	updateProduct,
	updateProductImageAlt,
	uploadProductImage,
} from "./server-functions";

export const API_CACHE_TIME_MS = 30 * 60 * 1000;

const cacheOptions = {
	staleTime: API_CACHE_TIME_MS,
	gcTime: API_CACHE_TIME_MS,
} as const;

const catalogKey = ["api", "catalog"] as const;
const adminKey = ["api", "admin"] as const;

export const apiQueryKeys = {
	health: ["api", "health"] as const,
	exchangeRate: ["api", "exchange-rate", "usd-cup"] as const,
	catalog: {
		all: catalogKey,
		products: (filters: ProductFilters = {}) =>
			[
				...catalogKey,
				"products",
				normalizeProductListFilters(filters),
			] as const,
		product: (id: string) => [...catalogKey, "product", id] as const,
		categories: [...catalogKey, "categories"] as const,
		featuredCategories: [...catalogKey, "categories", "featured"] as const,
	},
	admin: {
		all: adminKey,
		products: [...adminKey, "products"] as const,
		categories: [...adminKey, "categories"] as const,
		orders: [...adminKey, "orders"] as const,
		imageReprocess: [...adminKey, "image-reprocess"] as const,
	},
};

type ServerFnCaller<T> = T extends (...args: infer Args) => infer Result
	? (...args: Args) => Result
	: never;

export function healthQueryOptions(
	fetchHealth: ServerFnCaller<typeof getHealth> = getHealth,
) {
	return queryOptions({
		queryKey: apiQueryKeys.health,
		queryFn: ({ signal }) => fetchHealth({ signal }),
		...cacheOptions,
	});
}

// Corto: cuando el admin cambia la tasa, los clientes la ven en pocos minutos.
const EXCHANGE_RATE_CACHE_TIME_MS = 5 * 60 * 1000;

export function exchangeRateQueryOptions(
	fetchExchangeRate: ServerFnCaller<typeof getExchangeRate> = getExchangeRate,
) {
	return queryOptions({
		queryKey: apiQueryKeys.exchangeRate,
		queryFn: ({ signal }) => fetchExchangeRate({ signal }),
		staleTime: EXCHANGE_RATE_CACHE_TIME_MS,
		gcTime: EXCHANGE_RATE_CACHE_TIME_MS,
	});
}

/**
 * Pesos cubanos por 1 USD que fija el admin, o `null` si no hay tasa (en ese
 * caso los precios se muestran solo en USD).
 */
export function useUsdToCup(): number | null {
	const fetchExchangeRate = useServerFn(getExchangeRate);
	const { data } = useQuery(exchangeRateQueryOptions(fetchExchangeRate));
	return data?.usdToCup ?? null;
}

export function productsQueryOptions(
	filters: ProductFilters = {},
	fetchProducts: ServerFnCaller<typeof getProducts> = getProducts,
) {
	const normalizedFilters = normalizeProductListFilters(filters);
	return infiniteQueryOptions({
		queryKey: apiQueryKeys.catalog.products(normalizedFilters),
		queryFn: ({ pageParam, signal }) =>
			fetchProducts({
				data: { ...normalizedFilters, page: pageParam },
				signal,
			}),
		initialPageParam: 1,
		getNextPageParam: (lastPage) =>
			lastPage.hasMore ? lastPage.page + 1 : undefined,
		placeholderData: keepPreviousData,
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

/**
 * Reutiliza el producto ya cargado en cualquier página del listado infinito
 * para que la ficha no vuelva a pedirlo a la API al navegar desde `/productos`.
 */
export function seedProductFromListCache(queryClient: QueryClient, id: string) {
	const productKey = apiQueryKeys.catalog.product(id);
	if (queryClient.getQueryData<Product>(productKey)) {
		return;
	}

	const listQueries = queryClient.getQueryCache().findAll({
		queryKey: [...catalogKey, "products"],
	});
	for (const query of listQueries) {
		const data = query.state.data as
			| InfiniteData<ProductListResponse>
			| undefined;
		const product = data?.pages
			.flatMap((page) => page.items)
			.find((item) => item.id === id);
		if (!product) {
			continue;
		}

		queryClient.setQueryData(productKey, product, {
			updatedAt: query.state.dataUpdatedAt,
		});
		return;
	}
}

export function categoriesQueryOptions(
	fetchCategories: ServerFnCaller<typeof getCategories> = getCategories,
) {
	return queryOptions({
		queryKey: apiQueryKeys.catalog.categories,
		queryFn: ({ signal }) => fetchCategories({ signal }),
		...cacheOptions,
	});
}

export function featuredCategoriesQueryOptions(
	fetchFeaturedCategories: ServerFnCaller<
		typeof getFeaturedCategories
	> = getFeaturedCategories,
) {
	return queryOptions({
		queryKey: apiQueryKeys.catalog.featuredCategories,
		queryFn: ({ signal }) => fetchFeaturedCategories({ signal }),
		...cacheOptions,
	});
}

export function adminProductsQueryOptions(
	token: string,
	fetchAdminProducts: ServerFnCaller<
		typeof getAdminProducts
	> = getAdminProducts,
) {
	return queryOptions({
		queryKey: apiQueryKeys.admin.products,
		queryFn: ({ signal }) => fetchAdminProducts({ data: { token }, signal }),
		enabled: token.trim().length > 0,
		...cacheOptions,
	});
}

export function adminCategoriesQueryOptions(
	token: string,
	fetchAdminCategories: ServerFnCaller<
		typeof getAdminCategories
	> = getAdminCategories,
) {
	return queryOptions({
		queryKey: apiQueryKeys.admin.categories,
		queryFn: ({ signal }) => fetchAdminCategories({ data: { token }, signal }),
		enabled: token.trim().length > 0,
		...cacheOptions,
	});
}

export function adminOrdersQueryOptions(
	token: string,
	fetchAdminOrders: ServerFnCaller<typeof getAdminOrders> = getAdminOrders,
) {
	return queryOptions({
		queryKey: apiQueryKeys.admin.orders,
		queryFn: ({ signal }) => fetchAdminOrders({ data: { token }, signal }),
		enabled: token.trim().length > 0,
		...cacheOptions,
	});
}

export function useHealth() {
	const fetchHealth = useServerFn(getHealth);
	return useQuery(healthQueryOptions(fetchHealth));
}

export function useProducts(filters: ProductFilters = {}) {
	const fetchProducts = useServerFn(getProducts);
	return useInfiniteQuery(productsQueryOptions(filters, fetchProducts));
}

export function useSuspenseProducts(filters: ProductFilters = {}) {
	const fetchProducts = useServerFn(getProducts);
	return useSuspenseInfiniteQuery(productsQueryOptions(filters, fetchProducts));
}

export function useProduct(id: string, enabled = true) {
	const fetchProduct = useServerFn(getProduct);
	return useQuery({
		...productQueryOptions(id, fetchProduct),
		enabled: enabled && id.trim().length > 0,
	});
}

export function useSuspenseProduct(id: string) {
	const fetchProduct = useServerFn(getProduct);
	return useSuspenseQuery(productQueryOptions(id, fetchProduct));
}

export function useCategories() {
	const fetchCategories = useServerFn(getCategories);
	return useQuery(categoriesQueryOptions(fetchCategories));
}

export function useSuspenseCategories() {
	const fetchCategories = useServerFn(getCategories);
	return useSuspenseQuery(categoriesQueryOptions(fetchCategories));
}

export function useFeaturedCategories() {
	const fetchFeaturedCategories = useServerFn(getFeaturedCategories);
	return useQuery(featuredCategoriesQueryOptions(fetchFeaturedCategories));
}

export function useSuspenseFeaturedCategories() {
	const fetchFeaturedCategories = useServerFn(getFeaturedCategories);
	return useSuspenseQuery(
		featuredCategoriesQueryOptions(fetchFeaturedCategories),
	);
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

// ---------------------------------------------------------------------------
// Admin CRUD — mirrors backend /api/admin/* endpoints directly.
// ---------------------------------------------------------------------------

export function useLoginAdmin() {
	const login = useServerFn(loginAdmin);
	return useMutation({
		mutationFn: (password: string) => login({ data: { password } }),
	});
}

export function useLogoutAdmin() {
	const logout = useServerFn(logoutAdmin);
	return useMutation({
		mutationFn: (token?: string) => logout({ data: { token } }),
	});
}

export function useAdminProducts(token: string) {
	const fetchAdminProducts = useServerFn(getAdminProducts);
	return useQuery(adminProductsQueryOptions(token, fetchAdminProducts));
}

export function useAdminCategories(token: string) {
	const fetchAdminCategories = useServerFn(getAdminCategories);
	return useQuery(adminCategoriesQueryOptions(token, fetchAdminCategories));
}

export function useAdminOrders(token: string) {
	const fetchAdminOrders = useServerFn(getAdminOrders);
	return useQuery(adminOrdersQueryOptions(token, fetchAdminOrders));
}

export function useImageReprocessStatus(token: string, enabled = true) {
	const fetchStatus = useServerFn(getImageReprocessStatus);
	return useQuery({
		queryKey: apiQueryKeys.admin.imageReprocess,
		queryFn: ({ signal }) => fetchStatus({ data: { token }, signal }),
		enabled: enabled && token.trim().length > 0,
	});
}

export function useCreateProduct() {
	const queryClient = useQueryClient();
	const create = useServerFn(createProduct);
	return useMutation({
		mutationFn: ({ token, input }: { token: string; input: ProductInput }) =>
			create({ data: { token, input } }),
		onSuccess: () => {
			void queryClient.invalidateQueries({
				queryKey: apiQueryKeys.admin.products,
			});
			void queryClient.invalidateQueries({
				queryKey: apiQueryKeys.catalog.all,
			});
		},
	});
}

export function useUpdateProduct() {
	const queryClient = useQueryClient();
	const update = useServerFn(updateProduct);
	return useMutation({
		mutationFn: ({
			token,
			id,
			input,
		}: {
			token: string;
			id: string;
			input: ProductInput;
		}) => update({ data: { token, id, input } }),
		onSuccess: () => {
			void queryClient.invalidateQueries({
				queryKey: apiQueryKeys.admin.products,
			});
			void queryClient.invalidateQueries({
				queryKey: apiQueryKeys.catalog.all,
			});
		},
	});
}

export function useDeleteProduct() {
	const queryClient = useQueryClient();
	const remove = useServerFn(deleteProduct);
	return useMutation({
		mutationFn: ({ token, id }: { token: string; id: string }) =>
			remove({ data: { token, id } }),
		onSuccess: () => {
			void queryClient.invalidateQueries({
				queryKey: apiQueryKeys.admin.products,
			});
			void queryClient.invalidateQueries({
				queryKey: apiQueryKeys.catalog.all,
			});
		},
	});
}

export function useSetProductCategory() {
	const queryClient = useQueryClient();
	const assign = useServerFn(setProductCategory);
	return useMutation({
		mutationFn: ({
			token,
			id,
			categoryId,
		}: {
			token: string;
			id: string;
			categoryId: string | null;
		}) => assign({ data: { token, id, categoryId } }),
		onSuccess: () => {
			void queryClient.invalidateQueries({
				queryKey: apiQueryKeys.admin.products,
			});
			void queryClient.invalidateQueries({
				queryKey: apiQueryKeys.admin.categories,
			});
			void queryClient.invalidateQueries({
				queryKey: apiQueryKeys.catalog.all,
			});
		},
	});
}

export function useUploadProductImage() {
	const queryClient = useQueryClient();
	const upload = useServerFn(uploadProductImage);
	return useMutation({
		mutationFn: (form: FormData) => upload({ data: form }),
		onSuccess: () => {
			void queryClient.invalidateQueries({
				queryKey: apiQueryKeys.admin.products,
			});
			void queryClient.invalidateQueries({
				queryKey: apiQueryKeys.catalog.all,
			});
		},
	});
}

export function useReorderProductImages() {
	const queryClient = useQueryClient();
	const reorder = useServerFn(reorderProductImages);
	return useMutation({
		mutationFn: ({
			token,
			productId,
			ids,
		}: {
			token: string;
			productId: string;
			ids: string[];
		}) => reorder({ data: { token, productId, ids } }),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: apiQueryKeys.admin.products }),
	});
}

export function useUpdateProductImageAlt() {
	const queryClient = useQueryClient();
	const updateAlt = useServerFn(updateProductImageAlt);
	return useMutation({
		mutationFn: ({
			token,
			productId,
			imageId,
			altText,
		}: {
			token: string;
			productId: string;
			imageId: string;
			altText: string;
		}) => updateAlt({ data: { token, productId, imageId, altText } }),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: apiQueryKeys.admin.products }),
	});
}

export function useDeleteProductImage() {
	const queryClient = useQueryClient();
	const remove = useServerFn(deleteProductImage);
	return useMutation({
		mutationFn: ({
			token,
			productId,
			imageId,
		}: {
			token: string;
			productId: string;
			imageId: string;
		}) => remove({ data: { token, productId, imageId } }),
		onSuccess: () => {
			void queryClient.invalidateQueries({
				queryKey: apiQueryKeys.admin.products,
			});
			void queryClient.invalidateQueries({
				queryKey: apiQueryKeys.catalog.all,
			});
		},
	});
}

export function useGenerateImageThumbnails() {
	const queryClient = useQueryClient();
	const generate = useServerFn(generateImageThumbnails);
	return useMutation({
		mutationFn: ({ token }: { token: string }) => generate({ data: { token } }),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: apiQueryKeys.admin.products }),
	});
}

export function useStartImageReprocess() {
	const queryClient = useQueryClient();
	const start = useServerFn(startImageReprocess);
	return useMutation({
		mutationFn: ({ token }: { token: string }) => start({ data: { token } }),
		onSuccess: () =>
			queryClient.invalidateQueries({
				queryKey: apiQueryKeys.admin.imageReprocess,
			}),
	});
}

export function useCreateCategory() {
	const queryClient = useQueryClient();
	const create = useServerFn(createCategory);
	return useMutation({
		mutationFn: ({ token, input }: { token: string; input: CategoryInput }) =>
			create({ data: { token, input } }),
		onSuccess: () => {
			void queryClient.invalidateQueries({
				queryKey: apiQueryKeys.admin.categories,
			});
			void queryClient.invalidateQueries({
				queryKey: apiQueryKeys.catalog.all,
			});
		},
	});
}

export function useUpdateCategory() {
	const queryClient = useQueryClient();
	const update = useServerFn(updateCategory);
	return useMutation({
		mutationFn: ({
			token,
			id,
			input,
		}: {
			token: string;
			id: string;
			input: CategoryInput;
		}) => update({ data: { token, id, input } }),
		onSuccess: () => {
			void queryClient.invalidateQueries({
				queryKey: apiQueryKeys.admin.categories,
			});
			void queryClient.invalidateQueries({
				queryKey: apiQueryKeys.catalog.all,
			});
		},
	});
}

export function useDeleteCategory() {
	const queryClient = useQueryClient();
	const remove = useServerFn(deleteCategory);
	return useMutation({
		mutationFn: ({ token, id }: { token: string; id: string }) =>
			remove({ data: { token, id } }),
		onSuccess: () => {
			void queryClient.invalidateQueries({
				queryKey: apiQueryKeys.admin.categories,
			});
			void queryClient.invalidateQueries({
				queryKey: apiQueryKeys.admin.products,
			});
			void queryClient.invalidateQueries({
				queryKey: apiQueryKeys.catalog.all,
			});
		},
	});
}

export function useDeleteOrder() {
	const queryClient = useQueryClient();
	const remove = useServerFn(deleteOrder);
	return useMutation({
		mutationFn: ({ token, id }: { token: string; id: string }) =>
			remove({ data: { token, id } }),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: apiQueryKeys.admin.orders }),
	});
}

export function useSetExchangeRate() {
	const queryClient = useQueryClient();
	const save = useServerFn(setExchangeRate);
	return useMutation({
		mutationFn: ({
			token,
			usdToCup,
		}: {
			token: string;
			usdToCup: number | null;
		}) => save({ data: { token, usdToCup } }),
		onSuccess: (rate) => {
			queryClient.setQueryData(apiQueryKeys.exchangeRate, rate);
		},
	});
}

export function useUpdateOrderStatus() {
	const queryClient = useQueryClient();
	const update = useServerFn(updateOrderStatus);
	return useMutation({
		mutationFn: ({
			token,
			id,
			status,
		}: {
			token: string;
			id: string;
			status: OrderStatus;
		}) => update({ data: { token, id, status } }),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: apiQueryKeys.admin.orders }),
	});
}
