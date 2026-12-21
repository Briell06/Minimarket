import type { ErrorComponentProps } from "@tanstack/react-router";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { useInView } from "react-intersection-observer";
import { Button } from "#/components/ui/button";
import type { Product } from "#/lib/api-types";
import { formatPrice } from "#/lib/format";
import {
  emptyProductSearch,
  productFiltersFromSearch,
  productSearchSchema,
} from "#/lib/product-search";
import { API_CACHE_TIME_MS, productsQueryOptions, useSuspenseProducts } from "#/lib/queries";
import { productImageTransitionStyle } from "#/lib/view-transitions";

export const Route = createFileRoute("/productos")({
  validateSearch: productSearchSchema,
  loaderDeps: ({ search }) => productFiltersFromSearch(search),
  loader: async ({ context: { queryClient }, deps }) => {
    await queryClient.infiniteQuery({
      ...productsQueryOptions(deps),
      staleTime: API_CACHE_TIME_MS,
    });
  },
  staleTime: API_CACHE_TIME_MS,
  pendingComponent: ProductsPending,
  errorComponent: ProductsError,
  component: ProductsPage,
});

function ProductsPending() {
  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <output className="block text-base text-muted-foreground">Cargando productos…</output>
    </section>
  );
}

function ProductsError({ reset }: ErrorComponentProps) {
  return (
    <section className="mx-auto flex min-h-[50vh] w-full max-w-3xl flex-col justify-center px-4 py-16 sm:px-6 lg:px-8">
      <h1 className="font-display text-4xl font-bold tracking-tight text-foreground">
        No pudimos cargar los productos
      </h1>
      <p className="mt-4 max-w-xl text-lg leading-8 text-muted-foreground">
        Revisa tu conexión e inténtalo de nuevo.
      </p>
      <Button type="button" className="mt-6 w-fit" onClick={reset}>
        Reintentar
      </Button>
    </section>
  );
}

function ProductCard({ product }: { product: Product }) {
  const image = product.images[0];
  const imageUrl = image?.thumbUrl ?? image?.url;
  const hasDiscount =
    product.originalPrice !== undefined && product.originalPrice > product.basePrice;

  return (
    <Link
      to="/producto/$id"
      params={{ id: product.id }}
      className="group block h-full rounded-2xl focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
    >
      <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-border/70 bg-card transition-colors group-hover:border-primary/40">
        <div className="relative aspect-4/5 overflow-hidden bg-muted">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={image.altText || product.name}
              loading="lazy"
              decoding="async"
              style={productImageTransitionStyle(product.id)}
              className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
            />
          ) : (
            <div
              aria-hidden="true"
              style={productImageTransitionStyle(product.id)}
              className="flex h-full w-full items-center justify-center bg-linear-to-br from-secondary/30 to-muted font-display text-4xl font-bold text-primary/40"
            >
              {product.name.slice(0, 1)}
            </div>
          )}
          {hasDiscount && (
            <span className="absolute top-3 left-3 rounded-full bg-discount px-2.5 py-1 text-xs font-bold text-foreground">
              Oferta
            </span>
          )}
        </div>
        <div className="flex flex-1 flex-col gap-2 p-4">
          <h2 className="font-display text-lg leading-snug font-bold text-foreground">
            {product.name}
          </h2>
          <p className="line-clamp-2 text-sm leading-6 text-muted-foreground">
            {product.description}
          </p>
          <div className="mt-auto flex flex-wrap items-baseline gap-2 pt-2">
            <span className="font-display text-xl font-bold text-foreground">
              {formatPrice(product.basePrice)}
            </span>
            {hasDiscount && product.originalPrice !== undefined && (
              <span className="text-sm text-muted-foreground line-through">
                {formatPrice(product.originalPrice)}
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            {product.variants.length} {product.variants.length === 1 ? "variante" : "variantes"}
          </p>
        </div>
      </article>
    </Link>
  );
}

function ProductsPage() {
  const search = Route.useSearch();
  const productsQuery = useSuspenseProducts(productFiltersFromSearch(search));
  const products = productsQuery.data.pages.flatMap((page) => page.items);
  const total = productsQuery.data.pages[0]?.total ?? 0;
  const { fetchNextPage, hasNextPage, isFetchNextPageError, isFetchingNextPage } = productsQuery;
  const { ref: loadMoreRef, inView } = useInView({
    rootMargin: "400px 0px",
    skip: !hasNextPage || isFetchingNextPage || isFetchNextPageError,
  });

  useEffect(() => {
    if (inView && hasNextPage && !isFetchingNextPage && !isFetchNextPageError) {
      void fetchNextPage();
    }
  }, [fetchNextPage, hasNextPage, inView, isFetchNextPageError, isFetchingNextPage]);

  const isFiltered = Boolean(
    search.search || search.size || search.color || search.session || search.tier || search.ofertas,
  );

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-4xl font-bold tracking-tight text-foreground">
            {search.ofertas ? "Ofertas" : "Productos"}
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-7 text-muted-foreground">
            {isFiltered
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
          Mostrando {products.length} de {total} productos
        </span>
        {search.search && (
          <span className="rounded-full bg-muted px-3 py-1">Búsqueda: “{search.search}”</span>
        )}
      </div>

      {products.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-border p-10 text-center">
          <p className="font-display text-xl font-bold text-foreground">No encontramos productos</p>
          <p className="mt-2 text-sm text-muted-foreground">
            Prueba con otra búsqueda o limpia los filtros.
          </p>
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
            <output className="text-sm text-muted-foreground">Cargando más productos…</output>
          ) : isFetchNextPageError ? (
            <>
              <p className="text-sm text-destructive">No pudimos cargar más productos.</p>
              <Button type="button" variant="accent" size="xl" onClick={() => void fetchNextPage()}>
                Reintentar
              </Button>
            </>
          ) : (
            <Button type="button" variant="accent" size="xl" onClick={() => void fetchNextPage()}>
              Cargar más productos
            </Button>
          )}
        </div>
      ) : products.length > 0 ? (
        <p className="mt-10 text-center text-sm text-muted-foreground">
          Has visto todos los productos.
        </p>
      ) : null}
    </section>
  );
}
