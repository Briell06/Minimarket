import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { Breadcrumbs } from "#/components/breadcrumbs";
import { CartItemRow } from "#/components/cart-item-row";
import { CartSummary } from "#/components/cart-summary";
import { EmptyCart } from "#/components/empty-cart";
import { Badge } from "#/components/ui/badge";
import {
	selectCartHydrated,
	selectCartItems,
	useCartItemCount,
	useCartStore,
	useCartTotalCents,
} from "#/lib/cart-store";
import { cartPageHead } from "#/lib/seo";
import { reduceMotionPreferred } from "#/lib/view-transitions";

export const Route = createFileRoute("/carrito")({
	head: () => cartPageHead(),
	component: CartPage,
});

function CartPage() {
	const hydrated = useCartStore(selectCartHydrated);
	const items = useCartStore(selectCartItems);
	const itemCount = useCartItemCount();
	const totalCents = useCartTotalCents();
	const hasItems = hydrated && items.length > 0;
	const productCountLabel =
		itemCount === 1 ? "1 producto" : `${itemCount} productos`;
	const hadItemsRef = useRef(false);

	useEffect(() => {
		if (!hydrated) {
			return;
		}

		if (hadItemsRef.current && items.length === 0) {
			window.scrollTo({
				top: 0,
				behavior: reduceMotionPreferred() ? "auto" : "smooth",
			});
		}

		hadItemsRef.current = items.length > 0;
	}, [hydrated, items.length]);

	return (
		<article className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
			<Breadcrumbs
				className="mb-6"
				items={[{ label: "Inicio", to: "/" }, { label: "Carrito" }]}
			/>

			<header className="flex flex-col gap-3">
				<div className="flex flex-wrap items-center gap-3">
					<h1 className="font-display text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
						Tu carrito
					</h1>
					{hasItems && (
						<Badge variant="secondary" className="text-foreground">
							{productCountLabel}
						</Badge>
					)}
				</div>
				<p className="max-w-2xl text-base leading-7 text-muted-foreground">
					{hasItems
						? "Revisa cantidades y confirma tu pedido por WhatsApp."
						: "Aquí aparecerán los productos que añadas al carrito."}
				</p>
			</header>

			<div className="mt-8">
				{!hydrated ? (
					<output className="block text-base text-muted-foreground">
						Cargando tu carrito…
					</output>
				) : items.length === 0 ? (
					<EmptyCart />
				) : (
					<div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] xl:gap-12">
						<section aria-label="Productos en el carrito">
							<ul className="flex flex-col gap-4">
								{items.map((item) => (
									<CartItemRow key={item.productId} item={item} />
								))}
							</ul>
						</section>
						<CartSummary itemCount={itemCount} totalCents={totalCents} />
					</div>
				)}
			</div>
		</article>
	);
}
