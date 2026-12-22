import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useInView } from "react-intersection-observer";
import { BackToTopButton } from "#/components/back-to-top-button";
import { ProductCard } from "#/components/product-card";
import { ProductsError } from "#/components/products-error";
import { ProductsPending } from "#/components/products-pending";
import { Button } from "#/components/ui/button";
import {
	emptyProductSearch,
	productFiltersFromSearch,
	productSearchSchema,
} from "#/lib/product-search";
import {
	API_CACHE_TIME_MS,
	categoriesQueryOptions,
	productsQueryOptions,
	useCategories,
	useSuspenseProducts,
} from "#/lib/queries";
import { productsPageHead } from "#/lib/seo";
import { cn } from "#/lib/utils";

export const Route = createFileRoute("/productos")({
	validateSearch: productSearchSchema,
	loaderDeps: ({ search }) => productFiltersFromSearch(search),
	loader: async ({ context: { queryClient }, deps }) => {
		const products = await queryClient.infiniteQuery({
			...productsQueryOptions(deps),
			staleTime: API_CACHE_TIME_MS,
		});
		const categories = await queryClient
			.query({
				...categoriesQueryOptions(),
				staleTime: API_CACHE_TIME_MS,
			})
			.catch(() => []);
		const category = deps.category
			? (categories.find((item) => item.slug === deps.category) ?? null)
			: null;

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
	const categoriesQuery = useCategories();
	const categories = categoriesQuery.data ?? [];
	const categoryScrollRef = useRef<HTMLElement>(null);
	const [canScrollCategories, setCanScrollCategories] = useState({
		left: false,
		right: false,
	});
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

	useEffect(() => {
		const container = categoryScrollRef.current;
		if (!container) {
			return;
		}

		const updateScrollEdges = () => {
			const maxScrollLeft =
				categories.length > 0
					? container.scrollWidth - container.clientWidth
					: 0;
			const next = {
				left: container.scrollLeft > 2,
				right: maxScrollLeft - container.scrollLeft > 2,
			};
			setCanScrollCategories((current) =>
				current.left === next.left && current.right === next.right
					? current
					: next,
			);
		};

		updateScrollEdges();
		container.addEventListener("scroll", updateScrollEdges, { passive: true });
		const resizeObserver = new ResizeObserver(updateScrollEdges);
		resizeObserver.observe(container);
		return () => {
			container.removeEventListener("scroll", updateScrollEdges);
			resizeObserver.disconnect();
		};
	}, [categories.length]);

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
		<section className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
			<div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
				<div>
					<h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
						{search.ofertas ? "Ofertas" : "Productos"}
					</h1>
					<p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:mt-3 sm:text-base sm:leading-7">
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
						<Link
							to="/productos"
							search={emptyProductSearch}
							viewTransition={false}
						>
							Limpiar filtros
						</Link>
					</Button>
				)}
			</div>

			<div className="relative -mx-4 mt-5 sm:mx-0 sm:mt-6">
				<nav
					ref={categoryScrollRef}
					aria-label="Filtrar productos por categoría"
					className="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-1 sm:flex-wrap sm:overflow-visible sm:px-0"
				>
					<Link
						to="/productos"
						search={{ ...search, category: undefined }}
						viewTransition={false}
						aria-current={search.category ? undefined : "page"}
						className={
							search.category
								? "inline-flex min-h-11 shrink-0 items-center rounded-full border border-border/70 bg-card px-4 text-sm font-semibold whitespace-nowrap text-foreground transition-colors hover:border-primary/50 hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
								: "inline-flex min-h-11 shrink-0 items-center rounded-full border border-primary bg-primary px-4 text-sm font-semibold whitespace-nowrap text-primary-foreground transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
						}
					>
						Todos
					</Link>
					{categories.map((category) => {
						const isActive = search.category === category.slug;
						return (
							<Link
								key={category.id}
								to="/productos"
								search={{ ...search, category: category.slug }}
								viewTransition={false}
								aria-current={isActive ? "page" : undefined}
								className={
									isActive
										? "inline-flex min-h-11 shrink-0 items-center rounded-full border border-primary bg-primary px-4 text-sm font-semibold whitespace-nowrap text-primary-foreground transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
										: "inline-flex min-h-11 shrink-0 items-center rounded-full border border-border/70 bg-card px-4 text-sm font-semibold whitespace-nowrap text-foreground transition-colors hover:border-primary/50 hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
								}
							>
								{category.name}
							</Link>
						);
					})}
				</nav>

				<div
					aria-hidden="true"
					className={cn(
						"pointer-events-none absolute inset-y-0 left-0 flex w-10 items-center bg-linear-to-r from-background via-background/85 to-transparent pl-1 text-muted-foreground transition-opacity duration-200 sm:hidden",
						canScrollCategories.left ? "opacity-100" : "opacity-0",
					)}
				>
					<ChevronLeftIcon className="size-4" />
				</div>
				<div
					aria-hidden="true"
					className={cn(
						"pointer-events-none absolute inset-y-0 right-0 flex w-10 items-center justify-end bg-linear-to-l from-background via-background/85 to-transparent pr-1 text-muted-foreground transition-opacity duration-200 sm:hidden",
						canScrollCategories.right ? "opacity-100" : "opacity-0",
					)}
				>
					<ChevronRightIcon className="size-4" />
				</div>
			</div>

			<div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground sm:mt-4 sm:text-sm">
				<span>
					Mostrando {products.length} de {total} {itemLabel}
				</span>
				{search.search && (
					<span className="rounded-full bg-muted px-2.5 py-1 sm:px-3">
						Búsqueda: “{search.search}”
					</span>
				)}
			</div>

			{products.length === 0 ? (
				<div className="mt-8 rounded-2xl border border-dashed border-border p-6 text-center sm:mt-10 sm:p-10">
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
							<Link
								to="/productos"
								search={emptyProductSearch}
								viewTransition={false}
							>
								Ver todo el catálogo
							</Link>
						</Button>
					)}
				</div>
			) : (
				<div className="mt-5 grid grid-cols-2 gap-3 sm:mt-8 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
					{products.map((product) => (
						<ProductCard key={product.id} product={product} />
					))}
				</div>
			)}

			{hasNextPage ? (
				<div className="mt-8 flex flex-col items-center gap-4 sm:mt-10">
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
				<p className="mt-8 text-center text-sm text-muted-foreground sm:mt-10">
					Has visto todas las {itemLabel}.
				</p>
			) : null}

			<BackToTopButton />
		</section>
	);
}
