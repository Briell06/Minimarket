import type { ErrorComponentProps } from "@tanstack/react-router";
import { PageError } from "./page-error";

export function ProductError({ reset }: ErrorComponentProps) {
	return <PageError title="No pudimos cargar el producto" onRetry={reset} />;
}
