import { createFileRoute } from "@tanstack/react-router";
import { CategoriesError } from "#/components/categories-error";
import { CategoriesPending } from "#/components/categories-pending";
import { CategoryCard } from "#/components/category-card";
import {
	API_CACHE_TIME_MS,
	categoriesQueryOptions,
	useSuspenseCategories,
} from "#/lib/queries";
import { categoriesPageHead } from "#/lib/seo";

export const Route = createFileRoute("/categorias")({
	loader: async ({ context: { queryClient } }) => {
		const categories = await queryClient.query({
			...categoriesQueryOptions(),
			staleTime: API_CACHE_TIME_MS,
		});
		return { categories };
	},
	head: ({ loaderData }) => categoriesPageHead(loaderData?.categories ?? []),
	staleTime: API_CACHE_TIME_MS,
	pendingComponent: CategoriesPending,
	errorComponent: CategoriesError,
	component: CategoriesPage,
});

function CategoriesPage() {
	const categoriesQuery = useSuspenseCategories();
	const categories = categoriesQuery.data;

	return (
		<section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
			<h1 className="font-display text-4xl font-bold tracking-tight text-foreground">
				Categorías
			</h1>
			<p className="mt-4 max-w-2xl text-lg leading-8 text-muted-foreground">
				Explora el catálogo por categoría y encuentra lo que necesitas.
			</p>

			{categories.length === 0 ? (
				<div className="mt-10 rounded-2xl border border-dashed border-border p-10 text-center">
					<p className="font-display text-xl font-bold text-foreground">
						Aún no hay categorías disponibles
					</p>
				</div>
			) : (
				<div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
					{categories.map((category) => (
						<CategoryCard key={category.id} category={category} />
					))}
				</div>
			)}
		</section>
	);
}
