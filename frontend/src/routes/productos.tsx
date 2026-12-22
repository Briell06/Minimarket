import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { useInView } from "react-intersection-observer";
import { ProductCard } from "#/components/product-card";
import { ProductsError } from "#/components/products-error";
import { ProductsPending } from "#/components/products-pending";
import { Button } from "#/components/ui/button";
import type { Category } from "#/lib/api-types";
import {
	emptyProductSearch,
	productFiltersFromSearch,
	productSearchSchema,
} from "#/lib/product-search";
import {
	API_CACHE_TIME_MS,
	categoriesQueryOptions,
	productsQueryOptions,
	useSuspenseProducts,
} from "#/lib/queries";
import { productsPageHead } from "#/lib/seo";

export const Route = createFileRoute("/productos")({
	validateSearch: productSearchSchema,
	loaderDeps: ({ search }) => productFiltersFromSearch(search),
	loader: async ({ context: { queryClient }, deps }) => {
		const products = await queryClient.infiniteQuery({
			...productsQueryOptions(deps),
			staleTime: API_CACHE_TIME_MS,
		});
		let category: Category | null = null;
		if (deps.category) {
			const categories = await queryClient
				.query({
					...categoriesQueryOptions(),
					staleTime: API_CACHE_TIME_MS,
				})
				.catch(() => []);
			category = categories.find((item) => item.slug === deps.category) ?? null;
		}

		return {
			filters: deps,
			category,
			items:
				products.pages[0]?.items
					.slice(0, 24)
					.map(({ id, name }) => ({ id, name })) ?? [],
		};
	},
	head: ({ loaderData }) =>
		productsPageHead({
			filters: loaderData?.filters ?? {},
			category: loaderData?.category ?? null,
			items: loaderData?.items ?? [],
		}),
	staleTime: API_CACHE_TIME_MS,
	pendingComponent: ProductsPending,
	errorComponent: ProductsError,
	component: ProductsPage,
});

function ProductsPage() {
	const search = Route.useSearch();
	const productsQuery = useSuspenseProducts(productFiltersFromSearch(search));
	const products = productsQuery.data.pages.flatMap((page) => page.items);
	const total = productsQuery.data.pages[0]?.total ?? 0;
	const {
		fetchNextPage,
		hasNextPage,
		isFetchNextPageError,
		isFetchingNextPage,
	} = productsQuery;
	const { ref: loadMoreRef, inView } = useInView({
		rootMargin: "400px 0px",
		skip: !hasNextPage || isFetchingNextPage || isFetchNextPageError,
	});

	useEffect(() => {
		if (inView && hasNextPage && !isFetchingNextPage && !isFetchNextPageError) {
			void fetchNextPage();
		}
	}, [
		fetchNextPage,
		hasNextPage,
		inView,
		isFetchNextPageError,
		isFetchingNextPage,
	]);

	const hasAdditionalFilters = Boolean(search.search || search.category);
	const isFiltered = hasAdditionalFilters || Boolean(search.ofertas);
	const itemLabel = search.ofertas
		? total === 1
			? "oferta"
			: "ofertas"
		: total === 1
			? "producto"
			: "productos";

	return (
		<section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
			<div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
				<div>
					<h1 className="font-display text-4xl font-bold tracking-tight text-foreground">
						{search.ofertas ? "Ofertas" : "Productos"}
					</h1>
					<p className="mt-3 max-w-2xl text-base leading-7 text-muted-foreground">
						{search.ofertas
							? hasAdditionalFilters
								? "Ofertas que coinciden con tus filtros."
								: "Productos con descuento por tiempo limitado."
							: isFiltered
								? "Resultados de tu búsqueda en el catálogo."
								: "Explora el catálogo y elige lo que necesitas."}
					</p>
				</div>
				{isFiltered && (
					<Button asChild variant="link" className="w-fit px-0">
						<Link to="/productos" search={emptyProductSearch}>
							Limpiar filtros
						</Link>
					</Button>
				)}
			</div>

			<div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
				<span>
					Mostrando {products.length} de {total} {itemLabel}
				</span>
				{search.search && (
					<span className="rounded-full bg-muted px-3 py-1">
						Búsqueda: “{search.search}”
					</span>
				)}
			</div>

			{products.length === 0 ? (
				<div className="mt-10 rounded-2xl border border-dashed border-border p-10 text-center">
					<p className="font-display text-xl font-bold text-foreground">
						{search.ofertas
							? "No hay ofertas disponibles"
							: "No encontramos productos"}
					</p>
					<p className="mt-2 text-sm text-muted-foreground">
						{search.ofertas
							? "Prueba con otra búsqueda o vuelve al catálogo completo."
							: "Prueba con otra búsqueda o limpia los filtros."}
					</p>
					{isFiltered && (
						<Button asChild variant="outline" className="mt-5 w-fit">
							<Link to="/productos" search={emptyProductSearch}>
								Ver todo el catálogo
							</Link>
						</Button>
					)}
				</div>
			) : (
				<div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
					{products.map((product) => (
						<ProductCard key={product.id} product={product} />
					))}
				</div>
			)}

			{hasNextPage ? (
				<div className="mt-10 flex flex-col items-center gap-4">
					<div ref={loadMoreRef} aria-hidden="true" className="h-px w-full" />
					{isFetchingNextPage ? (
						<output className="text-sm text-muted-foreground">
							Cargando más {itemLabel}…
						</output>
					) : isFetchNextPageError ? (
						<>
							<p className="text-sm text-destructive">
								No pudimos cargar más {itemLabel}.
							</p>
							<Button
								type="button"
								variant="accent"
								size="xl"
								onClick={() => void fetchNextPage()}
							>
								Reintentar
							</Button>
						</>
					) : (
						<Button
							type="button"
							variant="accent"
							size="xl"
							onClick={() => void fetchNextPage()}
						>
							Cargar más {itemLabel}
						</Button>
					)}
				</div>
			) : products.length > 0 ? (
				<p className="mt-10 text-center text-sm text-muted-foreground">
					Has visto todas las {itemLabel}.
				</p>
			) : null}
		</section>
	);
}
