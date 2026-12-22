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
import { homePageHead } from "#/lib/seo";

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
	head: () => homePageHead(),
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
