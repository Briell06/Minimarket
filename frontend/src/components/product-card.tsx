import { Link } from "@tanstack/react-router";
import { CheckIcon, ShoppingBagIcon } from "lucide-react";
import { useInView } from "react-intersection-observer";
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
	const { ref: cardRef, inView } = useInView({
		rootMargin: "120px 0px",
		initialInView: true,
	});
	const transitionName = (name: string) =>
		inView ? { viewTransitionName: name } : undefined;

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
	const addButtonShortLabel = added ? "Añadido" : "Añadir";

	return (
		<article
			ref={cardRef}
			className="flex h-full flex-col rounded-2xl border border-border/70 bg-card transition-colors hover:border-primary/40"
		>
			<Link
				to="/producto/$id"
				params={{ id: product.id }}
				className="group block rounded-t-2xl focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
			>
				<div
					className="view-transition-element relative aspect-4/5 overflow-hidden rounded-t-2xl bg-muted"
					style={inView ? productImageTransitionStyle(product.id) : undefined}
				>
					{imageUrl ? (
						<img
							src={imageUrl}
							alt={image.altText || product.name}
							loading="lazy"
							decoding="async"
							className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
						/>
					) : (
						<div
							aria-hidden="true"
							className="flex h-full w-full items-center justify-center bg-linear-to-br from-secondary/30 to-muted font-display text-4xl font-bold text-primary/40"
						>
							{product.name.slice(0, 1)}
						</div>
					)}
					{hasDiscount && (
						<span
							style={transitionName(`discount-badge-${product.id}`)}
							className="view-transition-element view-transition-secondary absolute top-2 left-2 rounded-full bg-discount px-2 py-0.5 text-[11px] leading-none font-bold text-foreground sm:top-3 sm:left-3 sm:px-2.5 sm:py-1 sm:text-xs"
						>
							Oferta
						</span>
					)}
				</div>
			</Link>

			<div className="flex flex-1 flex-col gap-1.5 p-3 sm:gap-2 sm:p-4">
				<h2
					className="view-transition-element view-transition-secondary line-clamp-2 font-display text-sm leading-snug font-bold text-foreground sm:text-lg"
					style={transitionName(`name-${product.id}`)}
				>
					<Link
						to="/producto/$id"
						params={{ id: product.id }}
						title={product.name}
						className="rounded-sm underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
					>
						{product.name}
					</Link>
				</h2>
				<p className="hidden text-sm leading-6 text-muted-foreground sm:line-clamp-2">
					{product.description}
				</p>
				<div className="mt-auto flex flex-col gap-2 pt-1.5 sm:pt-2">
					<div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 sm:gap-2">
						<span
							style={transitionName(`price-${product.id}`)}
							className="view-transition-element view-transition-secondary font-display text-base font-bold text-foreground sm:text-xl"
						>
							{formatPrice(product.basePrice)}
						</span>
						{hasDiscount && product.originalPrice !== undefined && (
							<span
								style={transitionName(`original-price-${product.id}`)}
								className="view-transition-element view-transition-secondary text-xs text-muted-foreground line-through sm:text-sm"
							>
								{formatPrice(product.originalPrice)}
							</span>
						)}
					</div>
					<Button
						type="button"
						variant="accent"
						size="xl"
						className="view-transition-element mt-1 min-h-11 w-full gap-1.5 px-3 text-xs font-semibold sm:gap-2 sm:px-5 sm:text-sm"
						aria-label={`${addButtonLabel}: ${product.name}`}
						onClick={handleAddToCart}
						style={transitionName(`add-to-cart-${product.id}`)}
					>
						{added ? (
							<CheckIcon data-icon="inline-start" aria-hidden="true" />
						) : (
							<ShoppingBagIcon data-icon="inline-start" aria-hidden="true" />
						)}
						<span className="sm:hidden">{addButtonShortLabel}</span>
						<span className="hidden sm:inline">{addButtonLabel}</span>
					</Button>
				</div>
			</div>
		</article>
	);
}
