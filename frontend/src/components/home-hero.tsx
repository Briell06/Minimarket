import { Link } from "@tanstack/react-router";
import {
	ArrowRightIcon,
	BadgePercentIcon,
	MessageCircleIcon,
} from "lucide-react";
import { useSuspenseFeaturedCategories } from "#/lib/queries";
import { HeroSearch } from "./hero-search";
import { Button } from "./ui/button";
import { Card } from "./ui/card";

export function HomeHero() {
	const featuredCategories = useSuspenseFeaturedCategories().data;
	const heroCategory = featuredCategories.find((category) => category.imageUrl);
	const heroImageSrc = heroCategory?.imageUrl || "/media/home/hero-market.webp";
	const heroImageAlt = heroCategory
		? `Imagen de la categoría ${heroCategory.name}`
		: "Carrito de compras en el pasillo de un mercado";

	return (
		<section className="relative -mt-19 overflow-hidden bg-primary pt-19 text-primary-foreground lg:-mt-20 lg:pt-20">
			<div className="mx-auto grid w-full max-w-7xl items-center gap-14 px-4 pt-12 pb-24 sm:px-6 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:gap-16 lg:px-8 lg:pt-16 lg:pb-28">
				<div className="flex flex-col items-start">
					<h1 className="landing-rise text-balance font-display text-[clamp(2.6rem,5.4vw,4.4rem)] leading-[0.98] font-bold tracking-[-0.035em]">
						Todo tu mercado, a un mensaje de distancia.
					</h1>
					<p
						className="landing-rise mt-6 max-w-xl text-pretty text-base leading-7 text-primary-foreground/85 sm:text-lg sm:leading-8"
						style={{ animationDelay: "110ms" }}
					>
						Frutas, despensa y lo que falta en casa, en un solo lugar. Elige tus
						productos, arma tu carrito y confirma tu pedido por WhatsApp.
					</p>
					<div
						className="landing-rise mt-8 w-full"
						style={{ animationDelay: "210ms" }}
					>
						<HeroSearch />
					</div>
					<div
						className="landing-rise mt-7 flex flex-wrap items-center gap-3"
						style={{ animationDelay: "310ms" }}
					>
						<Button
							asChild
							variant="accent"
							size="xl"
							className="group px-6 font-semibold"
						>
							<Link to="/productos">
								Explorar productos
								<ArrowRightIcon
									data-icon="inline-end"
									aria-hidden="true"
									className="transition-transform duration-300 ease-out motion-safe:group-hover:translate-x-0.5"
								/>
							</Link>
						</Button>
						<Button
							asChild
							variant="header"
							size="xl"
							className="border border-primary-foreground/30 px-6 font-semibold"
						>
							<Link to="/productos" search={{ ofertas: true }}>
								<BadgePercentIcon data-icon="inline-start" aria-hidden="true" />
								Ver ofertas
							</Link>
						</Button>
					</div>
				</div>

				<div className="relative mx-auto w-full max-w-100 lg:mx-0 lg:max-w-116 lg:justify-self-end">
					<div
						className="landing-reveal relative aspect-4/5 overflow-hidden rounded-4xl border border-primary-foreground/15 shadow-2xl shadow-black/30"
						style={{ animationDelay: "160ms" }}
					>
						<img
							src={heroImageSrc}
							alt={heroImageAlt}
							width={1000}
							height={1353}
							fetchPriority="high"
							decoding="async"
							className="h-full w-full object-cover"
						/>
					</div>

					<Link
						to="/productos"
						search={{ ofertas: true }}
						aria-label="Ver ofertas de la semana"
						style={{ animationDelay: "420ms" }}
						className="landing-pop absolute -top-4 right-0 flex size-24 rotate-[7deg] flex-col items-center justify-center rounded-full border-[3px] border-primary bg-discount text-center text-foreground shadow-lg transition-[rotate,scale] duration-300 ease-out hover:rotate-3 motion-safe:hover:scale-105 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary-foreground/70 focus-visible:ring-offset-4 focus-visible:ring-offset-primary sm:-top-5 sm:-right-5 sm:size-28"
					>
						<BadgePercentIcon className="size-5" aria-hidden="true" />
						<span className="font-display text-xl leading-none font-bold sm:text-2xl">
							Ofertas
						</span>
						<span className="mt-0.5 text-xs leading-tight font-bold">
							de la semana
						</span>
					</Link>

					<Card
						style={{ animationDelay: "520ms" }}
						className="landing-rise absolute -bottom-7 -left-3 w-64 -rotate-2 gap-0 rounded-2xl border-border bg-background p-4 text-foreground shadow-xl sm:-left-8 sm:w-72 sm:p-5"
					>
						<div className="flex items-start gap-3">
							<span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-success/15 text-success">
								<MessageCircleIcon className="size-5" aria-hidden="true" />
							</span>
							<div>
								<p className="font-display text-lg leading-snug font-bold">
									Pide por WhatsApp
								</p>
								<p className="mt-1 text-sm leading-6 text-muted-foreground">
									Revisa tu carrito y envía el resumen en un toque.
								</p>
							</div>
						</div>
					</Card>
				</div>
			</div>
		</section>
	);
}
