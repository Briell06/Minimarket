import { TanStackDevtools } from "@tanstack/react-devtools";
import type { QueryClient } from "@tanstack/react-query";
import {
	createRootRouteWithContext,
	HeadContent,
	Scripts,
	useRouterState,
} from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import { Footer } from "#/components/footer";
import { Navbar } from "#/components/navbar";
import { useCartHydration } from "#/hooks/use-cart-hydration";
import ClerkProvider from "#/integrations/clerk/provider";
import TanStackQueryDevtools from "#/integrations/tanstack-query/devtools";
import { exchangeRateQueryOptions } from "#/lib/queries";
import { createRootHead } from "#/lib/seo";
import appCss from "../styles.css?url";

interface MyRouterContext {
	queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<MyRouterContext>()({
	// La tasa USD→CUP se precarga para que el SSR ya pinte los precios en CUP.
	// Si falla, la tienda sigue funcionando y muestra solo USD.
	loader: async ({ context: { queryClient } }) => {
		try {
			await queryClient.ensureQueryData(exchangeRateQueryOptions());
		} catch (error) {
			console.error("[exchange-rate]", error);
		}
	},
	head: () => createRootHead(appCss),
	shellComponent: RootDocument,
});

function RootDocument({ children }: { children: React.ReactNode }) {
	useCartHydration();
	const isAdmin = useRouterState({
		select: (state) =>
			state.location.pathname === "/admin" ||
			state.location.pathname.startsWith("/admin/"),
	});

	return (
		<html lang="es">
			<head>
				<HeadContent />
			</head>
			<body>
				<ClerkProvider>
					<a
						href="#contenido"
						className="fixed top-4 left-4 z-50 -translate-y-24 rounded-md bg-background px-4 py-3 text-sm font-semibold text-foreground shadow-lg transition-transform focus:translate-y-0"
					>
						Saltar al contenido
					</a>
					<div className="flex min-h-dvh flex-col">
						{!isAdmin && <Navbar />}
						<main
							id="contenido"
							tabIndex={-1}
							className={
								isAdmin
									? "flex-1 outline-none"
									: "flex-1 scroll-mt-24 pt-19 outline-none lg:pt-20"
							}
						>
							{children}
						</main>
						{!isAdmin && <Footer />}
					</div>
					<TanStackDevtools
						config={{
							position: "bottom-right",
						}}
						plugins={[
							{
								name: "Tanstack Router",
								render: <TanStackRouterDevtoolsPanel />,
							},
							TanStackQueryDevtools,
						]}
					/>
				</ClerkProvider>
				<Scripts />
			</body>
		</html>
	);
}
