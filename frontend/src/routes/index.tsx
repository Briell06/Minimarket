import { createFileRoute, Link } from "@tanstack/react-router";
import {
	ArrowRightIcon,
	BadgePercentIcon,
	MessageCircleIcon,
} from "lucide-react";
import { HeroSearch } from "#/components/hero-search";
import { Button } from "#/components/ui/button";
import { Card } from "#/components/ui/card";

const categoryLinkClassName =
	"group relative flex flex-col justify-end overflow-hidden rounded-2xl bg-primary text-primary-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background";

const categoryImageClassName =
	"absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]";

const categoryOverlayClassName =
	"absolute inset-0 bg-gradient-to-t from-primary via-primary/60 to-primary/0";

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

export const Route = createFileRoute("/")({
	head: () => ({
		meta: [
			{ title: "Boommarket | Tu mercado, a un mensaje de distancia" },
			{
				name: "description",
				content:
					"Elige frutas, despensa y lo que falta en casa. Arma tu carrito y confirma tu pedido por WhatsApp en Boommarket.",
			},
			{
				property: "og:title",
				content: "Boommarket | Tu mercado, a un mensaje de distancia",
			},
			{
				property: "og:description",
				content:
					"Elige tus productos, arma tu carrito y confirma tu pedido por WhatsApp.",
			},
			{ property: "og:type", content: "website" },
		],
	}),
	component: Home,
});

function Home() {
	return (
		<>
			<section className="relative overflow-hidden bg-primary text-primary-foreground">
				<div className="mx-auto grid w-full max-w-7xl items-center gap-14 px-4 pt-12 pb-24 sm:px-6 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:gap-16 lg:px-8 lg:pt-16 lg:pb-28">
					<div className="flex flex-col items-start">
						<h1 className="text-balance font-display text-[clamp(2.6rem,5.4vw,4.4rem)] leading-[0.98] font-bold tracking-[-0.035em]">
							Todo tu mercado, a un mensaje de distancia.
						</h1>
						<p className="mt-6 max-w-xl text-pretty text-base leading-7 text-primary-foreground/85 sm:text-lg sm:leading-8">
							Frutas, despensa y lo que falta en casa, en un solo lugar. Elige
							tus productos, arma tu carrito y confirma tu pedido por WhatsApp.
						</p>
						<HeroSearch className="mt-8" />
						<div className="mt-7 flex flex-wrap items-center gap-3">
							<Button
								asChild
								variant="accent"
								size="xl"
								className="px-6 font-semibold"
							>
								<Link to="/productos">
									Explorar productos
									<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
								</Link>
							</Button>
							<Button
								asChild
								variant="header"
								size="xl"
								className="border border-primary-foreground/30 px-6 font-semibold"
							>
								<Link to="/productos" search={{ ofertas: true }}>
									<BadgePercentIcon
										data-icon="inline-start"
										aria-hidden="true"
									/>
									Ver ofertas
								</Link>
							</Button>
						</div>
					</div>

					<div className="relative mx-auto w-full max-w-[25rem] lg:mx-0 lg:max-w-[29rem] lg:justify-self-end">
						<div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] border border-primary-foreground/15 shadow-2xl shadow-black/30">
							<img
								src="/media/home/hero-market.webp"
								alt="Carrito de compras en el pasillo de un mercado"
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
							className="absolute -top-4 right-0 flex size-24 rotate-[7deg] flex-col items-center justify-center rounded-full border-[3px] border-primary bg-discount text-center text-foreground shadow-lg transition-transform hover:rotate-[3deg] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary-foreground/70 focus-visible:ring-offset-4 focus-visible:ring-offset-primary sm:-top-5 sm:-right-5 sm:size-28"
						>
							<BadgePercentIcon className="size-5" aria-hidden="true" />
							<span className="font-display text-xl leading-none font-bold sm:text-2xl">
								Ofertas
							</span>
							<span className="mt-0.5 text-xs leading-tight font-bold">
								de la semana
							</span>
						</Link>

						<Card className="absolute -bottom-7 -left-3 w-64 rotate-[-2deg] gap-0 rounded-2xl border-border bg-background p-4 text-foreground shadow-xl sm:-left-8 sm:w-72 sm:p-5">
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

			<section
				aria-labelledby="categorias-title"
				className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24"
			>
				<div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
					<div className="max-w-2xl">
						<h2
							id="categorias-title"
							className="font-display text-3xl leading-tight font-bold tracking-[-0.025em] text-foreground sm:text-4xl"
						>
							Encuentra lo que buscas
						</h2>
						<p className="mt-3 text-pretty text-base leading-7 text-muted-foreground sm:text-lg">
							Explora por categoría y agrega tus favoritos al carrito.
						</p>
					</div>
					<Button
						asChild
						variant="link"
						size="xl"
						className="self-start px-0 font-semibold md:self-auto"
					>
						<Link to="/productos">
							Ver todo el catálogo
							<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
						</Link>
					</Button>
				</div>

				<div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-12 lg:grid-rows-[16rem_16rem] lg:gap-5">
					<Link
						to="/productos"
						className={`${categoryLinkClassName} min-h-[22rem] sm:col-span-2 lg:col-span-6 lg:row-span-2 lg:min-h-0`}
					>
						<img
							src="/media/home/frescos.webp"
							alt=""
							width={714}
							height={952}
							loading="lazy"
							decoding="async"
							className={categoryImageClassName}
						/>
						<div aria-hidden="true" className={categoryOverlayClassName} />
						<div className="relative flex flex-col gap-1.5 p-6 sm:p-7">
							<h3 className="font-display text-2xl font-bold tracking-[-0.02em] sm:text-3xl">
								Frutas y verduras
							</h3>
							<p className="max-w-sm text-sm leading-6 text-primary-foreground/85">
								Frutas y verduras frescas para tu mesa.
							</p>
						</div>
					</Link>

					<Link
						to="/productos"
						className={`${categoryLinkClassName} min-h-56 lg:col-span-3 lg:min-h-0`}
					>
						<img
							src="/media/home/panaderia.webp"
							alt=""
							width={800}
							height={1072}
							loading="lazy"
							decoding="async"
							className={categoryImageClassName}
						/>
						<div aria-hidden="true" className={categoryOverlayClassName} />
						<div className="relative flex flex-col gap-1 p-5">
							<h3 className="font-display text-xl font-bold tracking-[-0.015em] sm:text-2xl">
								Panadería
							</h3>
							<p className="text-sm leading-6 text-primary-foreground/85">
								Panes y horneados para tu mesa.
							</p>
						</div>
					</Link>

					<Link
						to="/productos"
						className={`${categoryLinkClassName} min-h-56 lg:col-span-3 lg:min-h-0`}
					>
						<img
							src="/media/home/despensa.webp"
							alt=""
							width={800}
							height={1008}
							loading="lazy"
							decoding="async"
							className={categoryImageClassName}
						/>
						<div aria-hidden="true" className={categoryOverlayClassName} />
						<div className="relative flex flex-col gap-1 p-5">
							<h3 className="font-display text-xl font-bold tracking-[-0.015em] sm:text-2xl">
								Despensa
							</h3>
							<p className="text-sm leading-6 text-primary-foreground/85">
								Aceites, granos y básicos para tu cocina.
							</p>
						</div>
					</Link>

					<div className="relative flex flex-col justify-between gap-6 overflow-hidden rounded-2xl bg-discount p-6 text-foreground sm:col-span-2 lg:col-span-6 lg:p-8">
						<BadgePercentIcon
							aria-hidden="true"
							className="pointer-events-none absolute -right-6 -bottom-8 size-48 rotate-[-12deg] text-primary/10"
						/>
						<div className="relative max-w-md">
							<h3 className="font-display text-2xl font-bold tracking-[-0.02em] sm:text-3xl">
								Ofertas de la semana
							</h3>
							<p className="mt-2 text-sm leading-6 text-foreground/80 sm:text-base">
								Precios especiales en productos seleccionados. Aprovecha antes
								de que se terminen.
							</p>
						</div>
						<Button
							asChild
							variant="default"
							size="xl"
							className="relative w-fit px-5 font-semibold"
						>
							<Link to="/productos" search={{ ofertas: true }}>
								Ver ofertas
								<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
							</Link>
						</Button>
					</div>
				</div>
			</section>

			<section
				aria-labelledby="como-comprar-title"
				className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6 lg:px-8 lg:pb-24"
			>
				<div className="grid overflow-hidden rounded-[2rem] border border-border/70 bg-card lg:grid-cols-2">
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
								className="font-display text-3xl leading-tight font-bold tracking-[-0.025em] text-foreground sm:text-4xl"
							>
								Tu pedido, en tres pasos
							</h2>
							<p className="mt-3 text-pretty text-base leading-7 text-muted-foreground">
								Sin llamadas ni vueltas: armas tu carrito y coordinas todo por
								WhatsApp.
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
										<h3 className="text-base font-bold text-foreground">
											{step.title}
										</h3>
										<p className="mt-1 text-sm leading-6 text-muted-foreground">
											{step.description}
										</p>
									</div>
								</li>
							))}
						</ol>
						<div className="flex flex-wrap items-center gap-x-5 gap-y-3">
							<Button
								asChild
								variant="accent"
								size="xl"
								className="px-6 font-semibold"
							>
								<Link to="/productos">
									Empezar a comprar
									<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
								</Link>
							</Button>
							<Button
								asChild
								variant="link"
								size="xl"
								className="px-0 font-semibold"
							>
								<Link to="/carrito">Ver mi carrito</Link>
							</Button>
						</div>
					</div>
				</div>
			</section>
		</>
	);
}
