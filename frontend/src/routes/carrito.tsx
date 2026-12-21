import { createFileRoute, Link } from "@tanstack/react-router";
import {
	ArrowLeftIcon,
	MessageCircleIcon,
	MinusIcon,
	PlusIcon,
	ShoppingBagIcon,
	Trash2Icon,
} from "lucide-react";
import { useState } from "react";
import { Badge } from "#/components/ui/badge";
import { Button } from "#/components/ui/button";
import { Card, CardContent } from "#/components/ui/card";
import { Separator } from "#/components/ui/separator";
import type { CartItem } from "#/lib/cart-store";
import {
	MAX_CART_ITEM_QUANTITY,
	selectCartHydrated,
	selectCartItems,
	useCartItemCount,
	useCartStore,
	useCartTotalCents,
} from "#/lib/cart-store";
import { formatPriceCents } from "#/lib/format";
import { emptyProductSearch } from "#/lib/product-search";
import { productImageTransitionStyle } from "#/lib/view-transitions";

export const Route = createFileRoute("/carrito")({ component: CartPage });

function CartBreadcrumb() {
	return (
		<nav aria-label="Migas de pan" className="mb-6">
			<ol className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
				<li>
					<Link
						to="/"
						className="rounded-sm underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
					>
						Inicio
					</Link>
				</li>
				<li aria-hidden="true">/</li>
				<li aria-current="page" className="font-semibold text-foreground">
					Carrito
				</li>
			</ol>
		</nav>
	);
}

function maxQuantityForItem(item: CartItem) {
	if (item.stockQuantity === null) {
		return MAX_CART_ITEM_QUANTITY;
	}
	return Math.min(
		MAX_CART_ITEM_QUANTITY,
		Math.max(0, Math.trunc(item.stockQuantity)),
	);
}

function CartItemRow({ item }: { item: CartItem }) {
	const incrementItem = useCartStore((state) => state.incrementItem);
	const decrementItem = useCartStore((state) => state.decrementItem);
	const removeItem = useCartStore((state) => state.removeItem);
	const maxQuantity = maxQuantityForItem(item);

	return (
		<li>
			<article className="flex gap-4 rounded-2xl border border-border/70 bg-card p-4 sm:gap-5 sm:p-5">
				<Link
					to="/producto/$id"
					params={{ id: item.productId }}
					className="group relative block aspect-[4/5] w-24 shrink-0 overflow-hidden rounded-xl bg-muted focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:w-28"
				>
					{item.imageUrl ? (
						<img
							src={item.imageUrl}
							alt={item.name}
							loading="lazy"
							decoding="async"
							style={productImageTransitionStyle(item.productId)}
							className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
						/>
					) : (
						<span
							aria-hidden="true"
							style={productImageTransitionStyle(item.productId)}
							className="flex h-full w-full items-center justify-center bg-gradient-to-br from-secondary/30 to-muted font-display text-3xl font-bold text-primary/40"
						>
							{item.name.slice(0, 1)}
						</span>
					)}
				</Link>

				<div className="flex min-w-0 flex-1 flex-col gap-3">
					<div className="flex items-start justify-between gap-2">
						<div className="min-w-0">
							<Link
								to="/producto/$id"
								params={{ id: item.productId }}
								className="rounded-sm font-display text-lg leading-snug font-bold text-foreground underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
							>
								{item.name}
							</Link>
							<p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted-foreground">
								<span>Talla: {item.size}</span>
								<span>Color: {item.color}</span>
							</p>
							<p className="mt-1 text-sm text-muted-foreground">
								{formatPriceCents(item.unitPriceCents)} c/u
							</p>
						</div>
						<Button
							type="button"
							variant="ghost"
							size="icon-xl"
							aria-label={`Quitar ${item.name} del carrito`}
							className="shrink-0 text-muted-foreground hover:text-destructive"
							onClick={() => removeItem(item.variantId)}
						>
							<Trash2Icon aria-hidden="true" />
						</Button>
					</div>

					<div className="mt-auto flex flex-wrap items-center justify-between gap-3">
						<fieldset className="m-0 flex min-w-0 items-center rounded-lg border border-border bg-background p-0">
							<legend className="sr-only">Cantidad de {item.name}</legend>
							<Button
								type="button"
								variant="ghost"
								size="icon-xl"
								aria-label={`Disminuir cantidad de ${item.name}`}
								disabled={item.quantity <= 1}
								onClick={() => decrementItem(item.variantId)}
							>
								<MinusIcon aria-hidden="true" />
							</Button>
							<output
								aria-label={`Cantidad seleccionada: ${item.quantity}`}
								className="min-w-8 text-center text-sm font-semibold text-foreground"
							>
								{item.quantity}
							</output>
							<Button
								type="button"
								variant="ghost"
								size="icon-xl"
								aria-label={`Aumentar cantidad de ${item.name}`}
								disabled={item.quantity >= maxQuantity}
								onClick={() => incrementItem(item.variantId)}
							>
								<PlusIcon aria-hidden="true" />
							</Button>
						</fieldset>

						<p className="font-display text-xl font-bold text-foreground">
							{formatPriceCents(item.unitPriceCents * item.quantity)}
						</p>
					</div>
				</div>
			</article>
		</li>
	);
}

function CartSummary({
	itemCount,
	totalCents,
}: {
	itemCount: number;
	totalCents: number;
}) {
	const clearCart = useCartStore((state) => state.clearCart);
	const [confirmClear, setConfirmClear] = useState(false);

	return (
		<aside
			aria-labelledby="cart-summary-title"
			className="lg:sticky lg:top-28 lg:self-start"
		>
			<Card className="gap-0 rounded-3xl border-border/70 bg-card p-6 shadow-none">
				<CardContent className="flex flex-col gap-5 p-0">
					<h2
						id="cart-summary-title"
						className="font-display text-2xl font-bold tracking-[-0.015em] text-foreground"
					>
						Resumen del pedido
					</h2>

					<dl className="flex flex-col gap-3 text-sm">
						<div className="flex items-center justify-between gap-4">
							<dt className="text-muted-foreground">Artículos</dt>
							<dd className="font-semibold text-foreground">{itemCount}</dd>
						</div>
						<div className="flex items-center justify-between gap-4">
							<dt className="text-muted-foreground">Subtotal</dt>
							<dd className="font-semibold text-foreground">
								{formatPriceCents(totalCents)}
							</dd>
						</div>
						<div className="flex items-center justify-between gap-4">
							<dt className="text-muted-foreground">Entrega</dt>
							<dd className="font-semibold text-foreground">A coordinar</dd>
						</div>
					</dl>

					<Separator />

					<div className="flex items-baseline justify-between gap-4">
						<span className="font-display text-lg font-bold text-foreground">
							Total
						</span>
						<span className="font-display text-3xl font-bold tracking-[-0.02em] text-foreground">
							{formatPriceCents(totalCents)}
						</span>
					</div>

					<p className="text-sm leading-6 text-muted-foreground">
						El total final se confirma al crear tu pedido por WhatsApp.
					</p>

					<Button
						asChild
						variant="accent"
						size="xl"
						className="w-full font-semibold"
					>
						<Link to="/productos" search={emptyProductSearch}>
							<ArrowLeftIcon data-icon="inline-start" aria-hidden="true" />
							Seguir comprando
						</Link>
					</Button>

					<div className="flex items-start gap-3 rounded-xl bg-muted/60 p-3 text-sm leading-6 text-muted-foreground">
						<MessageCircleIcon
							className="mt-0.5 size-4 shrink-0 text-success"
							aria-hidden="true"
						/>
						<p>Coordinamos disponibilidad y entrega por WhatsApp.</p>
					</div>

					{confirmClear ? (
						<div className="flex flex-col gap-3 rounded-xl border border-destructive/30 p-3">
							<p className="text-sm font-semibold text-foreground">
								¿Vaciar el carrito?
							</p>
							<div className="flex gap-2">
								<Button
									type="button"
									variant="destructive"
									size="sm"
									className="flex-1"
									onClick={() => {
										clearCart();
										setConfirmClear(false);
									}}
								>
									Sí, vaciar
								</Button>
								<Button
									type="button"
									variant="outline"
									size="sm"
									className="flex-1"
									onClick={() => setConfirmClear(false)}
								>
									Cancelar
								</Button>
							</div>
						</div>
					) : (
						<Button
							type="button"
							variant="ghost"
							size="sm"
							className="w-full text-muted-foreground hover:text-destructive"
							onClick={() => setConfirmClear(true)}
						>
							Vaciar carrito
						</Button>
					)}
				</CardContent>
			</Card>
		</aside>
	);
}

function EmptyCart() {
	return (
		<section className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-border bg-card/50 px-6 py-16 text-center">
			<span className="flex size-16 items-center justify-center rounded-full bg-primary/10 text-primary">
				<ShoppingBagIcon className="size-7" aria-hidden="true" />
			</span>
			<h2 className="mt-5 font-display text-3xl font-bold tracking-[-0.02em] text-foreground">
				Tu carrito está vacío
			</h2>
			<p className="mt-3 max-w-md text-base leading-7 text-muted-foreground">
				Explora el catálogo y añade tus productos favoritos para comenzar tu
				pedido.
			</p>
			<Button asChild variant="accent" size="xl" className="mt-6 font-semibold">
				<Link to="/productos" search={emptyProductSearch}>
					Explorar productos
				</Link>
			</Button>
		</section>
	);
}

function CartPage() {
	const hydrated = useCartStore(selectCartHydrated);
	const items = useCartStore(selectCartItems);
	const itemCount = useCartItemCount();
	const totalCents = useCartTotalCents();
	const hasItems = hydrated && items.length > 0;
	const productCountLabel =
		itemCount === 1 ? "1 producto" : `${itemCount} productos`;

	return (
		<article className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
			<CartBreadcrumb />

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
									<CartItemRow key={item.variantId} item={item} />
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
