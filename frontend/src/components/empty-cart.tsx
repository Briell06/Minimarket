import { Link } from "@tanstack/react-router";
import { ShoppingBagIcon } from "lucide-react";
import { emptyProductSearch } from "#/lib/product-search";
import { Button } from "./ui/button";

export function EmptyCart() {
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
