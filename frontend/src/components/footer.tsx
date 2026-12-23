import { Link } from "@tanstack/react-router";
import { ArrowUpIcon } from "lucide-react";
import { emptyProductSearch } from "#/lib/product-search";
import { Brand } from "./brand";
import { Button } from "./ui/button";
import { Separator } from "./ui/separator";

const footerLinkClassName =
	"inline-flex min-h-11 items-center rounded-sm text-sm font-semibold text-primary-foreground/80 underline-offset-4 transition-colors hover:text-primary-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-primary";

function scrollToTop() {
	const prefersReducedMotion = window.matchMedia(
		"(prefers-reduced-motion: reduce)",
	).matches;

	window.scrollTo({
		top: 0,
		behavior: prefersReducedMotion ? "auto" : "smooth",
	});
	document.getElementById("contenido")?.focus({ preventScroll: true });
}

export function Footer() {
	const currentYear = new Date().getFullYear();

	return (
		<footer className="bg-primary text-primary-foreground">
			<div className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-4 py-12 sm:px-6 lg:gap-12 lg:px-8 lg:py-16">
				<div className="grid gap-10 xl:grid-cols-12 xl:gap-16">
					<div className="flex flex-col items-start gap-5 xl:col-span-5">
						<Brand variant="footer" />
						<p className="max-w-md text-balance font-display text-2xl font-semibold leading-tight tracking-[-0.01em] text-primary-foreground sm:text-3xl">
							Tu compra de todos los días, simple y cercana.
						</p>
						<p className="max-w-sm text-pretty text-sm leading-6 text-primary-foreground/75">
							Elige lo que necesitas y coordina tu pedido por WhatsApp.
						</p>
					</div>

					<nav
						aria-labelledby="footer-store"
						className="flex flex-col gap-3 xl:col-span-4 xl:col-start-9"
					>
						<h2
							id="footer-store"
							className="text-sm font-bold tracking-wide text-primary-foreground uppercase"
						>
							Tienda
						</h2>
						<ul className="grid grid-cols-2 gap-x-6 sm:max-w-xs">
							<li>
								<Link to="/" className={footerLinkClassName}>
									Inicio
								</Link>
							</li>
							<li>
								<Link
									to="/productos"
									search={emptyProductSearch}
									className={footerLinkClassName}
								>
									Productos
								</Link>
							</li>
							<li>
								<Link
									to="/productos"
									search={{ ...emptyProductSearch, ofertas: true }}
									className={footerLinkClassName}
								>
									Ofertas
								</Link>
							</li>
							<li>
								<Link to="/categorias" className={footerLinkClassName}>
									Categorías
								</Link>
							</li>
							<li>
								<Link to="/carrito" className={footerLinkClassName}>
									Carrito
								</Link>
							</li>
						</ul>
					</nav>
				</div>

				<Separator className="bg-primary-foreground/15" />

				<div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
					<p className="text-sm text-primary-foreground/75">
						© {currentYear} Boommarket
					</p>
					<Button
						type="button"
						variant="header"
						size="xl"
						onClick={scrollToTop}
					>
						Volver arriba
						<ArrowUpIcon data-icon="inline-end" aria-hidden="true" />
					</Button>
				</div>
			</div>
		</footer>
	);
}
