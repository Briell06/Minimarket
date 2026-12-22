import { Link } from "@tanstack/react-router";
import type { Category } from "#/lib/api-types";
import { emptyProductSearch } from "#/lib/product-search";
import { Button } from "./ui/button";

export interface CategoryCardProps {
	category: Category;
}

export function CategoryCard({ category }: CategoryCardProps) {
	return (
		<article className="flex flex-col gap-4 rounded-2xl border border-border/70 bg-card p-6">
			{category.imageUrl ? (
				<div className="relative aspect-4/3 overflow-hidden rounded-xl bg-muted">
					<img
						src={category.imageUrl}
						alt={category.name}
						loading="lazy"
						decoding="async"
						className="h-full w-full object-cover"
					/>
				</div>
			) : null}
			<div>
				<h2 className="font-display text-2xl font-bold text-foreground">
					{category.name}
				</h2>
				<p className="mt-2 text-sm leading-6 text-muted-foreground">
					{category.description || "Productos seleccionados para tu mesa."}
				</p>
			</div>
			<p className="text-sm font-semibold text-muted-foreground">
				{category.productCount}{" "}
				{category.productCount === 1 ? "producto" : "productos"}
			</p>
			<Button asChild variant="accent" className="mt-auto w-fit">
				<Link
					to="/productos"
					search={{ ...emptyProductSearch, category: category.slug }}
				>
					Ver productos
				</Link>
			</Button>
		</article>
	);
}
