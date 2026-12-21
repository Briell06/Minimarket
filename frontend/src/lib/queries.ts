import {
	infiniteQueryOptions,
	keepPreviousData,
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
	CreateOrderInput,
	OrderStatus,
	ProductFilters,
	ProductInput,
	SessionInput,
	VariantInput,
} from "./api-types";
import {
	createOrder,
	createProduct,
	createSession,
	createVariant,
	deleteOrder,
	deleteProduct,
	deleteProductImage,
	deleteSession,
	deleteSessionBackground,
	deleteVariant,
	generateImageThumbnails,
	getAdminOrders,
	getAdminProducts,
	getAdminSessions,
	getHealth,
	getImageReprocessStatus,
	getPremiumProducts,
	getProduct,
	getProducts,
	getSessions,
	loginAdmin,
	logoutAdmin,
	reorderProductImages,
	setProductSession,
	startImageReprocess,
	updateOrderStatus,
	updateProduct,
	updateProductImageAlt,
	updateSession,
	updateVariant,
	uploadProductImage,
	uploadSessionBackground,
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
	catalog: {
		all: catalogKey,
		products: (filters: ProductFilters = {}) =>
			[
				...catalogKey,
				"products",
				normalizeProductListFilters(filters),
			] as const,
		product: (id: string) => [...catalogKey, "product", id] as const,
		sessions: [...catalogKey, "sessions"] as const,
		premium: [...catalogKey, "premium"] as const,
	},
	admin: {
		all: adminKey,
		products: [...adminKey, "products"] as const,
		sessions: [...adminKey, "sessions"] as const,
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

export function adminSessionsQueryOptions(
	token: string,
	fetchAdminSessions: ServerFnCaller<
		typeof getAdminSessions
	> = getAdminSessions,
) {
	return queryOptions({
		queryKey: apiQueryKeys.admin.sessions,
		queryFn: ({ signal }) => fetchAdminSessions({ data: { token }, signal }),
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

export function useSessions() {
	const fetchSessions = useServerFn(getSessions);
	return useQuery(sessionsQueryOptions(fetchSessions));
}

export function useSuspenseSessions() {
	const fetchSessions = useServerFn(getSessions);
	return useSuspenseQuery(sessionsQueryOptions(fetchSessions));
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

export function useAdminSessions(token: string) {
	const fetchAdminSessions = useServerFn(getAdminSessions);
	return useQuery(adminSessionsQueryOptions(token, fetchAdminSessions));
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

export function useSetProductSession() {
	const queryClient = useQueryClient();
	const assign = useServerFn(setProductSession);
	return useMutation({
		mutationFn: ({
			token,
			id,
			sessionId,
		}: {
			token: string;
			id: string;
			sessionId: string | null;
		}) => assign({ data: { token, id, sessionId } }),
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

export function useCreateVariant() {
	const queryClient = useQueryClient();
	const create = useServerFn(createVariant);
	return useMutation({
		mutationFn: ({
			token,
			productId,
			input,
		}: {
			token: string;
			productId: string;
			input: VariantInput;
		}) => create({ data: { token, productId, input } }),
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

export function useUpdateVariant() {
	const queryClient = useQueryClient();
	const update = useServerFn(updateVariant);
	return useMutation({
		mutationFn: ({
			token,
			productId,
			variantId,
			input,
		}: {
			token: string;
			productId: string;
			variantId: string;
			input: VariantInput;
		}) => update({ data: { token, productId, variantId, input } }),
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

export function useDeleteVariant() {
	const queryClient = useQueryClient();
	const remove = useServerFn(deleteVariant);
	return useMutation({
		mutationFn: ({
			token,
			productId,
			variantId,
		}: {
			token: string;
			productId: string;
			variantId: string;
		}) => remove({ data: { token, productId, variantId } }),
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

export function useCreateSession() {
	const queryClient = useQueryClient();
	const create = useServerFn(createSession);
	return useMutation({
		mutationFn: ({ token, input }: { token: string; input: SessionInput }) =>
			create({ data: { token, input } }),
		onSuccess: () => {
			void queryClient.invalidateQueries({
				queryKey: apiQueryKeys.admin.sessions,
			});
			void queryClient.invalidateQueries({
				queryKey: apiQueryKeys.catalog.all,
			});
		},
	});
}

export function useUpdateSession() {
	const queryClient = useQueryClient();
	const update = useServerFn(updateSession);
	return useMutation({
		mutationFn: ({
			token,
			id,
			input,
		}: {
			token: string;
			id: string;
			input: SessionInput;
		}) => update({ data: { token, id, input } }),
		onSuccess: () => {
			void queryClient.invalidateQueries({
				queryKey: apiQueryKeys.admin.sessions,
			});
			void queryClient.invalidateQueries({
				queryKey: apiQueryKeys.catalog.all,
			});
		},
	});
}

export function useDeleteSession() {
	const queryClient = useQueryClient();
	const remove = useServerFn(deleteSession);
	return useMutation({
		mutationFn: ({ token, id }: { token: string; id: string }) =>
			remove({ data: { token, id } }),
		onSuccess: () => {
			void queryClient.invalidateQueries({
				queryKey: apiQueryKeys.admin.sessions,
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

export function useUploadSessionBackground() {
	const queryClient = useQueryClient();
	const upload = useServerFn(uploadSessionBackground);
	return useMutation({
		mutationFn: (form: FormData) => upload({ data: form }),
		onSuccess: () => {
			void queryClient.invalidateQueries({
				queryKey: apiQueryKeys.admin.sessions,
			});
			void queryClient.invalidateQueries({
				queryKey: apiQueryKeys.catalog.all,
			});
		},
	});
}

export function useDeleteSessionBackground() {
	const queryClient = useQueryClient();
	const remove = useServerFn(deleteSessionBackground);
	return useMutation({
		mutationFn: ({ token, id }: { token: string; id: string }) =>
			remove({ data: { token, id } }),
		onSuccess: () => {
			void queryClient.invalidateQueries({
				queryKey: apiQueryKeys.admin.sessions,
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
