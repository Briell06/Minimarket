import { TanStackDevtools } from "@tanstack/react-devtools";
import type { QueryClient } from "@tanstack/react-query";
import {
	createRootRouteWithContext,
	HeadContent,
	Scripts,
} from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import { useEffect } from "react";
import { Footer } from "../components/footer";
import { Navbar } from "../components/navbar";
import ClerkProvider from "../integrations/clerk/provider";
import TanStackQueryDevtools from "../integrations/tanstack-query/devtools";
import { useCartStore } from "../lib/cart-store";
import appCss from "../styles.css?url";

interface MyRouterContext {
	queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<MyRouterContext>()({
	head: () => ({
		meta: [
			{
				charSet: "utf-8",
			},
			{
				name: "viewport",
				content: "width=device-width, initial-scale=1",
			},
			{
				title: "Boommarket | Tu compra de todos los días",
			},
		],
		links: [
			{
				rel: "stylesheet",
				href: appCss,
			},
		],
	}),
	shellComponent: RootDocument,
});

function CartHydration() {
	useEffect(() => {
		if (useCartStore.persist.hasHydrated()) {
			useCartStore.getState().markHydrated();
			return;
		}
		void useCartStore.persist.rehydrate();
	}, []);

	return null;
}

function RootDocument({ children }: { children: React.ReactNode }) {
	return (
		<html lang="es">
			<head>
				<HeadContent />
			</head>
			<body>
				<CartHydration />
				<ClerkProvider>
					<a
						href="#contenido"
						className="fixed top-4 left-4 z-50 -translate-y-24 rounded-md bg-background px-4 py-3 text-sm font-semibold text-foreground shadow-lg transition-transform focus:translate-y-0"
					>
						Saltar al contenido
					</a>
					<div className="flex min-h-dvh flex-col">
						<Navbar />
						<main
							id="contenido"
							tabIndex={-1}
							className="flex-1 scroll-mt-24 outline-none"
						>
							{children}
						</main>
						<Footer />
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
