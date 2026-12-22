import { createRouter as createTanStackRouter } from "@tanstack/react-router";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";
import { getContext } from "./integrations/tanstack-query/root-provider";
import { reduceMotionPreferred } from "./lib/view-transitions";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
	const context = getContext();

	const router = createTanStackRouter({
		routeTree,
		context,
		scrollRestoration: true,
		defaultPreload: "intent",
		defaultPreloadStaleTime: 0,
		defaultViewTransition: {
			types: ({ fromLocation, toLocation, pathChanged }) => {
				if (!pathChanged || reduceMotionPreferred()) {
					return false;
				}

				const fromIndex = fromLocation?.state?.__TSR_index;
				const toIndex = toLocation.state?.__TSR_index;
				return toIndex !== undefined &&
					fromIndex !== undefined &&
					toIndex < fromIndex
					? ["back"]
					: ["forward"];
			},
		},
	});

	setupRouterSsrQueryIntegration({ router, queryClient: context.queryClient });

	return router;
}

declare module "@tanstack/react-router" {
	interface Register {
		router: ReturnType<typeof getRouter>;
	}
}
