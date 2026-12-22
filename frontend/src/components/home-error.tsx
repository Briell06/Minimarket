import type { ErrorComponentProps } from "@tanstack/react-router";
import { PageError } from "./page-error";

export function HomeError({ reset }: ErrorComponentProps) {
	return (
		<PageError
			title="No pudimos cargar las categorías destacadas"
			onRetry={reset}
		/>
	);
}
