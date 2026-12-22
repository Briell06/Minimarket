import { Link } from "@tanstack/react-router";
import { CheckIcon, ShoppingBagIcon } from "lucide-react";
import { useAddedFeedback } from "#/hooks/use-added-feedback";
import type { Product } from "#/lib/api-types";
import { useCartStore } from "#/lib/cart-store";
import { formatPrice } from "#/lib/format";
import {
	productImageTransitionStyle,
	runViewTransition,
} from "#/lib/view-transitions";
import { Button } from "./ui/button";

export interface ProductCardProps {
	product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
	const image = product.images[0];
	const imageUrl = image?.thumbUrl ?? image?.url;
	const hasDiscount =
		product.originalPrice !== undefined &&
		product.originalPrice > product.basePrice;
	const addItem = useCartStore((state) => state.addItem);
	const { added, markAdded } = useAddedFeedback();

	function handleAddToCart() {
		runViewTransition(() => {
			addItem({
				productId: product.id,
				slug: product.slug,
				name: product.name,
				unitPriceCents: Math.round(product.basePrice * 100),
				imageUrl: imageUrl ?? null,
			});
			markAdded();
		});
	}

	const addButtonLabel = added ? "Añadido al carrito" : "Añadir al carrito";

	return (
		<article className="flex h-full flex-col rounded-2xl border border-border/70 bg-card transition-colors hover:border-primary/40">
			<Link
				to="/producto/$id"
				params={{ id: product.id }}
				className="group block rounded-t-2xl focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
			>
				<div className="relative aspect-4/5 overflow-hidden rounded-t-2xl bg-muted">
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
						<span
							style={{ viewTransitionName: `discount-badge-${product.id}` }}
							className="absolute top-3 left-3 rounded-full bg-discount px-2.5 py-1 text-xs font-bold text-foreground"
						>
							Oferta
						</span>
					)}
				</div>
			</Link>

			<div className="flex flex-1 flex-col gap-2 p-4">
				<h2
					className="font-display text-lg leading-snug font-bold text-foreground"
					style={{ viewTransitionName: `name-${product.id}` }}
				>
					<Link
						to="/producto/$id"
						params={{ id: product.id }}
						className="rounded-sm underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
					>
						{product.name}
					</Link>
				</h2>
				<p className="line-clamp-2 text-sm leading-6 text-muted-foreground">
					{product.description}
				</p>
				<div className="mt-auto flex flex-col gap-2 pt-2">
					<div className="flex flex-wrap items-baseline gap-2">
						<span
							style={{ viewTransitionName: `price-${product.id}` }}
							className="font-display text-xl font-bold text-foreground"
						>
							{formatPrice(product.basePrice)}
						</span>
						{hasDiscount && product.originalPrice !== undefined && (
							<span
								style={{ viewTransitionName: `original-price-${product.id}` }}
								className="text-sm text-muted-foreground line-through"
							>
								{formatPrice(product.originalPrice)}
							</span>
						)}
					</div>
					<Button
						type="button"
						variant="accent"
						size="xl"
						className="mt-1 w-full font-semibold"
						aria-label={`${addButtonLabel}: ${product.name}`}
						onClick={handleAddToCart}
						style={{ viewTransitionName: `add-to-cart-${product.id}` }}
					>
						{added ? (
							<>
								<CheckIcon data-icon="inline-start" aria-hidden="true" />
								{addButtonLabel}
							</>
						) : (
							<>
								<ShoppingBagIcon data-icon="inline-start" aria-hidden="true" />
								{addButtonLabel}
							</>
						)}
					</Button>
				</div>
			</div>
		</article>
	);
}
