import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
	return (
		<section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
			<h1 className="font-display text-4xl font-bold tracking-tight">
				Bienvenido a Boommarket
			</h1>
			<p className="mt-4 max-w-xl text-lg leading-8 text-muted-foreground">
				Tu compra de todos los días, simple y cercana.
			</p>
		</section>
	);
}
