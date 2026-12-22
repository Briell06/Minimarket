import { createFileRoute, notFound } from "@tanstack/react-router";
import { ProductDetail } from "#/components/product-detail";
import { ProductError } from "#/components/product-error";
import { ProductNotFound } from "#/components/product-not-found";
import { ProductPending } from "#/components/product-pending";
import {
	API_CACHE_TIME_MS,
	productQueryOptions,
	seedProductFromListCache,
	useSuspenseProduct,
} from "#/lib/queries";
import { productNotFoundHead, productPageHead } from "#/lib/seo";

function isNotFoundError(error: unknown) {
	return (
		typeof error === "object" &&
		error !== null &&
		"status" in error &&
		error.status === 404
	);
}

export const Route = createFileRoute("/producto/$id")({
	loader: async ({ context: { queryClient }, params: { id } }) => {
		try {
			seedProductFromListCache(queryClient, id);
			const product = await queryClient.query({
				...productQueryOptions(id),
				staleTime: API_CACHE_TIME_MS,
			});
			return { product };
		} catch (error) {
			if (isNotFoundError(error)) {
				throw notFound();
			}
			throw error;
		}
	},
	head: ({ loaderData }) =>
		loaderData?.product
			? productPageHead(loaderData.product)
			: productNotFoundHead(),
	staleTime: API_CACHE_TIME_MS,
	pendingComponent: ProductPending,
	errorComponent: ProductError,
	notFoundComponent: ProductNotFound,
	component: ProductPage,
});

function ProductPage() {
	const { id } = Route.useParams();
	const productQuery = useSuspenseProduct(id);

	return (
		<ProductDetail key={productQuery.data.id} product={productQuery.data} />
	);
}
