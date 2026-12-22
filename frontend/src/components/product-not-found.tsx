import { Link, useParams } from "@tanstack/react-router";
import { emptyProductSearch } from "#/lib/product-search";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";

export function ProductNotFound() {
	const { id } = useParams({ from: "/producto/$id" });

	return (
		<section className="mx-auto flex min-h-[55vh] w-full max-w-3xl flex-col justify-center px-4 py-16 sm:px-6 lg:px-8">
			<Badge variant="outline" className="w-fit">
				Producto no encontrado
			</Badge>
			<h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-foreground">
				No encontramos este producto
			</h1>
			<p className="mt-4 max-w-xl text-base leading-7 text-muted-foreground">
				Puede que ya no esté disponible o que el enlace haya cambiado. Te
				esperamos en el resto del catálogo.
			</p>
			<p className="mt-2 font-mono text-xs text-muted-foreground">
				Referencia: {id}
			</p>
			<Button asChild variant="accent" size="xl" className="mt-6 w-fit">
				<Link to="/productos" search={emptyProductSearch}>
					Volver al catálogo
				</Link>
			</Button>
		</section>
	);
}
