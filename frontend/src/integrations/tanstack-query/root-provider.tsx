import { QueryClient } from "@tanstack/react-query";
import { API_CACHE_TIME_MS } from "../../lib/queries";

export function getContext() {
	const queryClient = new QueryClient({
		defaultOptions: {
			queries: {
				staleTime: API_CACHE_TIME_MS,
				gcTime: API_CACHE_TIME_MS,
			},
		},
	});

	return {
		queryClient,
	};
}
export default function TanstackQueryProvider() {}
