import { Link } from "@tanstack/react-router";
import { ArrowRightIcon } from "lucide-react";
import type { Category } from "#/lib/api-types";
import { emptyProductSearch } from "#/lib/product-search";

export interface CategoryCardProps {
	category: Category;
}

export function CategoryCard({ category }: CategoryCardProps) {
	const productCountLabel =
		category.productCount === 1 ? "producto" : "productos";

	return (
		<article className="h-full">
			<Link
				to="/productos"
				search={{ ...emptyProductSearch, category: category.slug }}
				className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border/70 bg-card transition-[border-color,box-shadow] duration-300 hover:border-primary/50 hover:shadow-[0_18px_40px_-24px_rgba(55,61,32,0.45)] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-safe:hover:-translate-y-1 motion-safe:transition-transform"
			>
				<div className="relative aspect-4/3 overflow-hidden bg-muted">
					{category.imageUrl ? (
						<img
							src={category.imageUrl}
							alt=""
							loading="lazy"
							decoding="async"
							className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04] motion-reduce:transition-none"
						/>
					) : (
						<div
							aria-hidden="true"
							className="flex h-full w-full items-center justify-center bg-linear-to-br from-primary via-secondary to-muted"
						>
							<span className="font-display text-7xl leading-none font-bold text-primary-foreground/30">
								{category.name.slice(0, 1)}
							</span>
						</div>
					)}
					<div
						aria-hidden="true"
						className="absolute inset-0 bg-linear-to-t from-primary/35 via-transparent to-transparent"
					/>
					<span className="absolute bottom-3 left-3 rounded-full bg-background/90 px-3 py-1 text-xs font-semibold text-foreground shadow-sm backdrop-blur-sm">
						{category.productCount} {productCountLabel}
					</span>
				</div>

				<div className="flex flex-1 flex-col p-5 sm:p-6">
					<h2 className="font-display text-2xl leading-tight font-bold tracking-[-0.015em] text-foreground">
						{category.name}
					</h2>
					<p className="mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground">
						{category.description || "Productos seleccionados para tu mesa."}
					</p>

					<div className="mt-auto flex items-center justify-between gap-4 pt-5">
						<span className="text-sm font-semibold text-accent">
							Ver productos
						</span>
						<span
							aria-hidden="true"
							className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-[background-color,transform] duration-300 group-hover:bg-accent group-hover:translate-x-0.5"
						>
							<ArrowRightIcon className="size-4" />
						</span>
					</div>
				</div>
			</Link>
		</article>
	);
}
