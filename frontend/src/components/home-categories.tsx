import { Link } from "@tanstack/react-router";
import { ArrowRightIcon, BadgePercentIcon } from "lucide-react";
import type { Category } from "#/lib/api-types";
import { useSuspenseCategories } from "#/lib/queries";
import { cn } from "#/lib/utils";
import { CategoryTile } from "./category-tile";
import { Button } from "./ui/button";

/** Categorías que van antes del bloque de ofertas (la 1ª, destacada). */
const CATEGORIES_BEFORE_OFFERS = 3;
const DEFAULT_CATEGORY_DESCRIPTION = "Productos seleccionados para tu mesa.";

function renderTile(category: Category, featured: boolean) {
	return (
		<CategoryTile
			key={category.id}
			slug={category.slug}
			title={category.name}
			description={category.description || DEFAULT_CATEGORY_DESCRIPTION}
			imageSrc={category.imageUrl || undefined}
			featured={featured}
		/>
	);
}

/**
 * Todas las categorías visibles que gestiona el admin (en su `sortOrder`)
 * más el bloque de ofertas.
 */
export function HomeCategories() {
	const { data: categories } = useSuspenseCategories();
	const beforeOffers = categories.slice(0, CATEGORIES_BEFORE_OFFERS);
	const afterOffers = categories.slice(CATEGORIES_BEFORE_OFFERS);

	return (
		<section
			aria-labelledby="categorias-title"
			className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24"
		>
			<div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
				<div className="max-w-2xl">
					<h2
						id="categorias-title"
						className="font-display text-3xl leading-tight font-bold tracking-tight text-foreground sm:text-4xl"
					>
						Encuentra lo que buscas
					</h2>
					<p className="mt-3 text-pretty text-base leading-7 text-muted-foreground sm:text-lg">
						Explora por categoría y agrega tus favoritos al carrito.
					</p>
				</div>
				<Button
					asChild
					variant="link"
					size="xl"
					className="group self-start px-0 font-semibold md:self-auto"
				>
					<Link to="/productos">
						Ver todo el catálogo
						<ArrowRightIcon
							data-icon="inline-end"
							aria-hidden="true"
							className="transition-transform duration-300 ease-out motion-safe:group-hover:translate-x-0.5"
						/>
					</Link>
				</Button>
			</div>

			<div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-flow-dense lg:auto-rows-[16rem] lg:grid-cols-12 lg:gap-5">
				{beforeOffers.map((category, index) =>
					renderTile(category, index === 0),
				)}

				<div
					className={cn(
						"group relative flex flex-col justify-between gap-6 overflow-hidden rounded-2xl bg-discount p-6 text-foreground transition-shadow duration-300 hover:shadow-[0_24px_50px_-32px_rgba(55,61,32,0.5)] sm:col-span-2 lg:col-span-6 lg:p-8",
						categories.length === 0 && "lg:col-span-12",
					)}
				>
					<BadgePercentIcon
						aria-hidden="true"
						className="pointer-events-none absolute -right-6 -bottom-8 size-48 -rotate-12 text-primary/10 transition-transform duration-700 ease-out motion-safe:group-hover:-rotate-6 motion-safe:group-hover:scale-110"
					/>
					<div className="relative max-w-md">
						<h3 className="font-display text-2xl font-bold tracking-[-0.02em] sm:text-3xl">
							Ofertas de la semana
						</h3>
						<p className="mt-2 text-sm leading-6 text-foreground/80 sm:text-base">
							Precios especiales en productos seleccionados. Aprovecha antes de
							que se terminen.
						</p>
					</div>
					<Button
						asChild
						variant="default"
						size="xl"
						className="group relative w-fit px-5 font-semibold"
					>
						<Link to="/productos" search={{ ofertas: true }}>
							Ver ofertas
							<ArrowRightIcon
								data-icon="inline-end"
								aria-hidden="true"
								className="transition-transform duration-300 ease-out motion-safe:group-hover:translate-x-0.5"
							/>
						</Link>
					</Button>
				</div>

				{afterOffers.map((category) => renderTile(category, false))}
			</div>
		</section>
	);
}
