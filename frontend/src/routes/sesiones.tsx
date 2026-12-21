import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/sesiones")({ component: SessionsPage });

function SessionsPage() {
	return (
		<section className="mx-auto flex min-h-[50vh] w-full max-w-3xl flex-col justify-center px-4 py-16 sm:px-6 lg:px-8">
			<h1 className="font-display text-4xl font-bold tracking-tight text-foreground">
				Colecciones
			</h1>
			<p className="mt-4 max-w-xl text-lg leading-8 text-muted-foreground">
				Pronto podrás descubrir productos reunidos para cada momento.
			</p>
		</section>
	);
}
