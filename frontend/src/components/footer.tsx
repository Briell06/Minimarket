import { Link } from "@tanstack/react-router";
import { ArrowUpIcon } from "lucide-react";
import { Button } from "./ui/button";
import { Separator } from "./ui/separator";

const purchaseSteps = [
  {
    title: "Elige tus productos",
    description: "Explora el catálogo y agrega lo que necesitas.",
  },
  {
    title: "Revisa tu carrito",
    description: "Ajusta cantidades y revisa el total de tu compra.",
  },
  {
    title: "Confirma por WhatsApp",
    description: "Envía el resumen de tu pedido y coordina la entrega.",
  },
] as const;

const footerLinkClassName =
  "inline-flex min-h-11 items-center rounded-sm text-sm font-semibold text-primary-foreground/80 underline-offset-4 transition-colors hover:text-primary-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-primary";

function scrollToTop() {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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
            <Link
              to="/"
              aria-label="Boommarket, ir al inicio"
              className="inline-flex min-h-11 shrink-0 items-baseline rounded-sm text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground focus-visible:ring-offset-4 focus-visible:ring-offset-primary"
            >
              <span className="font-display text-3xl font-bold leading-none tracking-[-0.06em]">
                Boom
              </span>
              <span className="-ml-0.5 text-lg font-extrabold leading-none tracking-[-0.055em]">
                market
              </span>
            </Link>
            <p className="max-w-md text-balance font-display text-2xl font-semibold leading-tight tracking-[-0.01em] text-primary-foreground sm:text-3xl">
              Tu compra de todos los días, simple y cercana.
            </p>
            <p className="max-w-sm text-pretty text-sm leading-6 text-primary-foreground/75">
              Elige lo que necesitas y coordina tu pedido por WhatsApp.
            </p>
          </div>

          <section
            aria-labelledby="footer-how-to-buy"
            className="flex flex-col gap-5 xl:col-span-7"
          >
            <h2 id="footer-how-to-buy" className="text-base font-bold text-primary-foreground">
              Cómo comprar
            </h2>
            <ol className="grid gap-6 sm:grid-cols-3 sm:gap-x-6">
              {purchaseSteps.map((step, index) => (
                <li key={step.title} className="flex flex-col gap-3">
                  <Separator className="bg-primary-foreground/15" />
                  <span
                    aria-hidden="true"
                    className="font-display text-3xl font-bold leading-none text-warning"
                  >
                    {index + 1}
                  </span>
                  <div className="flex flex-col gap-1.5">
                    <h3 className="text-pretty text-base font-bold leading-snug text-primary-foreground">
                      {step.title}
                    </h3>
                    <p className="text-pretty text-sm leading-6 text-primary-foreground/75">
                      {step.description}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <Separator className="bg-primary-foreground/15" />

        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
          <nav aria-label="Enlaces del pie de página">
            <ul className="flex flex-wrap items-center gap-x-4 gap-y-0 sm:gap-x-7">
              <li>
                <Link to="/" className={footerLinkClassName}>
                  Inicio
                </Link>
              </li>
              <li>
                <Link
                  to="/productos"
                  search={{ ofertas: undefined }}
                  className={footerLinkClassName}
                >
                  Productos
                </Link>
              </li>
              <li>
                <Link to="/productos" search={{ ofertas: true }} className={footerLinkClassName}>
                  Ofertas
                </Link>
              </li>
              <li>
                <Link to="/sesiones" className={footerLinkClassName}>
                  Colecciones
                </Link>
              </li>
              <li>
                <Link to="/carrito" className={footerLinkClassName}>
                  Carrito
                </Link>
              </li>
            </ul>
          </nav>

          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
            <p className="text-sm text-primary-foreground/75">© {currentYear} Boommarket</p>
            <Button type="button" variant="header" size="xl" onClick={scrollToTop}>
              Volver arriba
              <ArrowUpIcon data-icon="inline-end" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </div>
    </footer>
  );
}
