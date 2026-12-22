import { Link } from "@tanstack/react-router";
import { ArrowRightIcon } from "lucide-react";
import { Button } from "./ui/button";

const purchaseSteps = [
  {
    title: "Elige tus productos",
    description: "Explora el catálogo y agrega al carrito lo que necesitas.",
  },
  {
    title: "Revisa tu carrito",
    description: "Ajusta cantidades y confirma el total de tu compra.",
  },
  {
    title: "Confirma por WhatsApp",
    description: "Envíanos el resumen y coordina la entrega.",
  },
] as const;

export function HomeHowToBuy() {
  return (
    <section
      aria-labelledby="como-comprar-title"
      className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6 lg:px-8 lg:pb-24"
    >
      <div className="grid overflow-hidden rounded-4xl border border-border/70 bg-card lg:grid-cols-2">
        <div className="flex items-center justify-center p-6 sm:p-10 lg:p-12">
          <img
            src="/media/home/como-comprar.webp"
            alt="Una mano sostiene una bolsa de mercado que sale de la pantalla de un teléfono"
            width={800}
            height={1066}
            loading="lazy"
            decoding="async"
            className="h-auto w-full max-w-sm mix-blend-multiply"
          />
        </div>
        <div className="flex flex-col justify-center gap-6 border-t border-border/70 p-6 sm:p-10 lg:border-t-0 lg:border-l lg:p-12">
          <div>
            <h2
              id="como-comprar-title"
              className="font-display text-3xl leading-tight font-bold tracking-tight text-foreground sm:text-4xl"
            >
              Tu pedido, en tres pasos
            </h2>
            <p className="mt-3 text-pretty text-base leading-7 text-muted-foreground">
              Sin llamadas ni vueltas: armas tu carrito y coordinas todo por WhatsApp.
            </p>
          </div>
          <ol className="flex flex-col gap-5">
            {purchaseSteps.map((step, index) => (
              <li key={step.title} className="flex items-start gap-4">
                <span
                  aria-hidden="true"
                  className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary font-display text-lg leading-none font-bold text-primary-foreground"
                >
                  {index + 1}
                </span>
                <div>
                  <h3 className="text-base font-bold text-foreground">{step.title}</h3>
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">{step.description}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <Button asChild variant="accent" size="xl" className="px-6 font-semibold">
              <Link to="/productos">
                Empezar a comprar
                <ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="link" size="xl" className="px-0 font-semibold">
              <Link to="/carrito">Ver mi carrito</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
