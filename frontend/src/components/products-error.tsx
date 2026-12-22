import type { ErrorComponentProps } from "@tanstack/react-router";
import { PageError } from "./page-error";

export function ProductsError({ reset }: ErrorComponentProps) {
	return <PageError title="No pudimos cargar los productos" onRetry={reset} />;
}
