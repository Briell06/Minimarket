import { useAuth, useClerk } from "@clerk/tanstack-react-start";
import { Link } from "@tanstack/react-router";
import {
	ArrowLeftIcon,
	MessageCircleIcon,
	UserRoundPlusIcon,
} from "lucide-react";
import { useState } from "react";
import { selectCartItems, useCartStore } from "#/lib/cart-store";
import { formatPriceCents } from "#/lib/format";
import { emptyProductSearch } from "#/lib/product-search";
import { createWhatsAppOrderUrl } from "#/lib/whatsapp";
import { Button } from "./ui/button";
import { Card, CardContent } from "./ui/card";
import { Separator } from "./ui/separator";
import { WhatsAppIcon } from "./whatsapp-icon";

export interface CartSummaryProps {
	itemCount: number;
	totalCents: number;
}

export function CartSummary({ itemCount, totalCents }: CartSummaryProps) {
	const clearCart = useCartStore((state) => state.clearCart);
	const items = useCartStore(selectCartItems);
	const [confirmClear, setConfirmClear] = useState(false);
	const { isLoaded, isSignedIn } = useAuth();
	const clerk = useClerk();
	const whatsappUrl = createWhatsAppOrderUrl(items);
	const hasItems = items.length > 0 && itemCount > 0;
	const canBuy = hasItems && isLoaded && isSignedIn;
	const isSignedOut = isLoaded && !isSignedIn;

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
						{!hasItems
							? "Añade productos al carrito para poder comprar."
							: isSignedOut
								? "Regístrate o inicia sesión para enviar tu pedido por WhatsApp."
								: "Se abrirá WhatsApp con el resumen de tu pedido listo para enviar."}
					</p>

					{canBuy ? (
						<Button
							asChild
							variant="accent"
							size="xl"
							className="w-full font-semibold"
						>
							<a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
								<WhatsAppIcon data-icon="inline-start" className="size-4" />
								Comprar por WhatsApp
							</a>
						</Button>
					) : (
						<Button
							type="button"
							variant="accent"
							size="xl"
							className="w-full font-semibold"
							disabled={!hasItems || !isLoaded}
							onClick={() => clerk.openSignUp()}
						>
							{isSignedOut ? (
								<>
									<UserRoundPlusIcon
										data-icon="inline-start"
										aria-hidden="true"
									/>
									Regístrate para comprar
								</>
							) : (
								<>
									<WhatsAppIcon data-icon="inline-start" className="size-4" />
									Comprar por WhatsApp
								</>
							)}
						</Button>
					)}

					<Button
						asChild
						variant="outline"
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
										if (typeof window !== "undefined") {
											const prefersReducedMotion = window.matchMedia(
												"(prefers-reduced-motion: reduce)",
											).matches;
											window.scrollTo({
												top: 0,
												behavior: prefersReducedMotion ? "auto" : "smooth",
											});
										}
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
							variant="outline"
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
