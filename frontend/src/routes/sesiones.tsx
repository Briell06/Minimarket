import type { ErrorComponentProps } from "@tanstack/react-router";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "#/components/ui/button";
import { emptyProductSearch } from "#/lib/product-search";
import {
	API_CACHE_TIME_MS,
	sessionsQueryOptions,
	useSuspenseSessions,
} from "#/lib/queries";

export const Route = createFileRoute("/sesiones")({
	loader: async ({ context: { queryClient } }) => {
		await queryClient.query({
			...sessionsQueryOptions(),
			staleTime: API_CACHE_TIME_MS,
		});
	},
	staleTime: API_CACHE_TIME_MS,
	pendingComponent: SessionsPending,
	errorComponent: SessionsError,
	component: SessionsPage,
});

function SessionsPending() {
	return (
		<section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
			<output className="block text-base text-muted-foreground">
				Cargando colecciones…
			</output>
		</section>
	);
}

function SessionsError({ reset }: ErrorComponentProps) {
	return (
		<section className="mx-auto flex min-h-[50vh] w-full max-w-3xl flex-col justify-center px-4 py-16 sm:px-6 lg:px-8">
			<h1 className="font-display text-4xl font-bold tracking-tight text-foreground">
				No pudimos cargar las colecciones
			</h1>
			<p className="mt-4 max-w-xl text-lg leading-8 text-muted-foreground">
				Revisa tu conexión e inténtalo de nuevo.
			</p>
			<Button type="button" className="mt-6 w-fit" onClick={reset}>
				Reintentar
			</Button>
		</section>
	);
}

function SessionsPage() {
	const sessionsQuery = useSuspenseSessions();
	const sessions = sessionsQuery.data;

	return (
		<section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
			<h1 className="font-display text-4xl font-bold tracking-tight text-foreground">
				Colecciones
			</h1>
			<p className="mt-4 max-w-2xl text-lg leading-8 text-muted-foreground">
				Descubre productos reunidos para cada momento.
			</p>

			{sessions.length === 0 ? (
				<div className="mt-10 rounded-2xl border border-dashed border-border p-10 text-center">
					<p className="font-display text-xl font-bold text-foreground">
						Aún no hay colecciones disponibles
					</p>
				</div>
			) : (
				<div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
					{sessions.map((session) => (
						<article
							key={session.id}
							className="flex flex-col gap-4 rounded-2xl border border-border/70 bg-card p-6"
						>
							<div>
								<h2 className="font-display text-2xl font-bold text-foreground">
									{session.name}
								</h2>
								<p className="mt-2 text-sm leading-6 text-muted-foreground">
									{session.description || "Productos seleccionados para ti."}
								</p>
							</div>
							<p className="text-sm font-semibold text-muted-foreground">
								{session.productCount}{" "}
								{session.productCount === 1 ? "producto" : "productos"}
							</p>
							<Button asChild variant="accent" className="mt-auto w-fit">
								<Link
									to="/productos"
									search={{ ...emptyProductSearch, session: session.id }}
								>
									Ver productos
								</Link>
							</Button>
						</article>
					))}
				</div>
			)}
		</section>
	);
}
