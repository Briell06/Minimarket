import {
	CheckIcon,
	MessageCircleIcon,
	ShieldCheckIcon,
	ShoppingBagIcon,
} from "lucide-react";
import { useState } from "react";
import { useAddedFeedback } from "#/hooks/use-added-feedback";
import type { Product } from "#/lib/api-types";
import { MAX_CART_ITEM_QUANTITY, useCartStore } from "#/lib/cart-store";
import { formatPrice } from "#/lib/format";
import { emptyProductSearch } from "#/lib/product-search";
import { runViewTransition } from "#/lib/view-transitions";
import { Breadcrumbs } from "./breadcrumbs";
import { ProductGallery } from "./product-gallery";
import { QuantityStepper } from "./quantity-stepper";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Card, CardContent } from "./ui/card";
import { Separator } from "./ui/separator";

export interface ProductDetailProps {
	product: Product;
}

export function ProductDetail({ product }: ProductDetailProps) {
	const images = product.images;
	const [selectedImageId, setSelectedImageId] = useState(images[0]?.id ?? "");
	const [quantity, setQuantity] = useState(1);
	const { added, markAdded, resetAdded } = useAddedFeedback();
	const addItem = useCartStore((state) => state.addItem);

	const selectedImage =
		images.find((image) => image.id === selectedImageId) ?? images[0];
	const displayPrice = product.basePrice;
	const originalPrice = product.originalPrice;
	const hasDiscount =
		originalPrice !== undefined && originalPrice > displayPrice;
	const discountPercent = hasDiscount
		? Math.round(((originalPrice - displayPrice) / originalPrice) * 100)
		: 0;

	function handleQuantityChange(nextQuantity: number) {
		setQuantity(nextQuantity);
		resetAdded();
	}

	function handleAddToCart() {
		runViewTransition(() => {
			addItem(
				{
					productId: product.id,
					slug: product.slug,
					name: product.name,
					unitPriceCents: Math.round(displayPrice * 100),
					imageUrl: selectedImage?.thumbUrl ?? selectedImage?.url ?? null,
				},
				quantity,
			);
			markAdded();
		});
	}

	return (
		<article className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
			<Breadcrumbs
				className="mb-6"
				items={[
					{ label: "Inicio", to: "/" },
					{
						label: "Productos",
						to: "/productos",
						search: emptyProductSearch,
					},
					{ label: product.name },
				]}
			/>

			<div className="grid gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] xl:gap-16">
				<ProductGallery
					product={product}
					images={images}
					selectedImage={selectedImage}
					onSelectImage={setSelectedImageId}
				/>

				<div className="flex flex-col gap-6 lg:sticky lg:top-28 lg:self-start">
					{hasDiscount && (
						<div className="flex flex-wrap items-center gap-2">
							<Badge
								className="bg-discount text-foreground hover:bg-discount"
								style={{ viewTransitionName: `discount-badge-${product.id}` }}
							>
								Oferta
							</Badge>
						</div>
					)}

					<div className="flex flex-col gap-4">
						<h1
							style={{ viewTransitionName: `name-${product.id}` }}
							className="text-balance font-display text-4xl leading-[1.02] font-bold tracking-[-0.03em] text-foreground sm:text-5xl"
						>
							{product.name}
						</h1>
						<p className="text-pretty text-base leading-7 text-muted-foreground">
							{product.description || "Un producto seleccionado para ti."}
						</p>
					</div>

					<div className="flex flex-wrap items-end gap-3">
						<span
							style={{ viewTransitionName: `price-${product.id}` }}
							className="font-display text-3xl leading-none font-bold text-foreground"
						>
							{formatPrice(displayPrice)}
						</span>
						{hasDiscount && originalPrice !== undefined && (
							<>
								<span
									style={{ viewTransitionName: `original-price-${product.id}` }}
									className="pb-0.5 text-lg text-muted-foreground line-through"
								>
									{formatPrice(originalPrice)}
								</span>
								<Badge className="mb-1 bg-discount text-foreground hover:bg-discount">
									-{discountPercent}%
								</Badge>
							</>
						)}
					</div>

					<Separator />

					<div className="grid gap-3 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-end">
						<QuantityStepper
							style={{ viewTransitionName: `quantity-${product.id}` }}
							value={quantity}
							min={1}
							max={MAX_CART_ITEM_QUANTITY}
							legend="Cantidad"
							onChange={handleQuantityChange}
						/>

						<Button
							type="button"
							variant="accent"
							size="xl"
							style={{
								viewTransitionName: `add-to-cart-${product.id}`,
							}}
							className="font-semibold"
							onClick={handleAddToCart}
						>
							{added ? (
								<>
									<CheckIcon data-icon="inline-start" aria-hidden="true" />
									Añadido al carrito
								</>
							) : (
								<>
									<ShoppingBagIcon
										data-icon="inline-start"
										aria-hidden="true"
									/>
									Añadir al carrito
								</>
							)}
						</Button>
					</div>

					{added && (
						<p
							aria-live="polite"
							className="text-sm font-semibold text-success"
						>
							Producto añadido al carrito.
						</p>
					)}

					<Card className="gap-0 rounded-2xl border-border/70 bg-card/70 p-4">
						<CardContent className="grid gap-4 p-0 sm:grid-cols-2">
							<div className="flex items-start gap-3">
								<span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-success/15 text-success">
									<MessageCircleIcon className="size-4" aria-hidden="true" />
								</span>
								<p className="text-sm leading-6 text-muted-foreground">
									<span className="font-semibold text-foreground">
										Compra por WhatsApp
									</span>
									<br />
									Confirmamos disponibilidad y entrega al instante.
								</p>
							</div>
							<div className="flex items-start gap-3">
								<span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-warning/25 text-foreground">
									<ShieldCheckIcon className="size-4" aria-hidden="true" />
								</span>
								<p className="text-sm leading-6 text-muted-foreground">
									<span className="font-semibold text-foreground">
										Selección cuidada
									</span>
									<br />
									Productos revisados antes de llegar a tus manos.
								</p>
							</div>
						</CardContent>
					</Card>
				</div>
			</div>
		</article>
	);
}
