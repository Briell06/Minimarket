import { createFileRoute } from "@tanstack/react-router";
import { HomeCategories } from "#/components/home-categories";
import { HomeError } from "#/components/home-error";
import { HomeHero } from "#/components/home-hero";
import { HomeHowToBuy } from "#/components/home-how-to-buy";
import { HomePending } from "#/components/home-pending";
import {
	API_CACHE_TIME_MS,
	featuredCategoriesQueryOptions,
} from "#/lib/queries";

export const Route = createFileRoute("/")({
	loader: async ({ context: { queryClient } }) => {
		await queryClient.query({
			...featuredCategoriesQueryOptions(),
			staleTime: API_CACHE_TIME_MS,
		});
	},
	staleTime: API_CACHE_TIME_MS,
	pendingComponent: HomePending,
	errorComponent: HomeError,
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
			<HomeHero />
			<HomeCategories />
			<HomeHowToBuy />
		</>
	);
}
