import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/productos")({
	validateSearch: (search) => {
		const query = typeof search.search === "string" ? search.search.trim() : "";
		const showOffers = search.ofertas === true || search.ofertas === "true";

		return {
			...(query ? { search: query } : {}),
			...(showOffers ? { ofertas: true as const } : {}),
		};
	},
	component: ProductsPage,
});

function ProductsPage() {
	const { search: query, ofertas } = Route.useSearch();

	return (
		<section className="mx-auto flex min-h-[50vh] w-full max-w-3xl flex-col justify-center px-4 py-16 sm:px-6 lg:px-8">
			<h1 className="font-display text-4xl font-bold tracking-tight text-foreground">
				{ofertas ? "Ofertas" : "Productos"}
			</h1>
			<p className="mt-4 max-w-xl text-lg leading-8 text-muted-foreground">
				Pronto podrás explorar el catálogo y elegir lo que necesitas.
			</p>
			{query && (
				<p className="mt-3 text-sm leading-6 text-muted-foreground">
					Búsqueda actual: “{query}”
				</p>
			)}
		</section>
	);
}
