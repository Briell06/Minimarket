import { Button } from "./ui/button";

export interface PageErrorProps {
	title: string;
	onRetry: () => void;
	description?: string;
	retryLabel?: string;
}

export function PageError({
	title,
	onRetry,
	description = "Revisa tu conexión e inténtalo de nuevo.",
	retryLabel = "Reintentar",
}: PageErrorProps) {
	return (
		<section className="mx-auto flex min-h-[50vh] w-full max-w-3xl flex-col justify-center px-4 py-16 sm:px-6 lg:px-8">
			<h1 className="font-display text-4xl font-bold tracking-tight text-foreground">
				{title}
			</h1>
			<p className="mt-4 max-w-xl text-lg leading-8 text-muted-foreground">
				{description}
			</p>
			<Button type="button" className="mt-6 w-fit" onClick={onRetry}>
				{retryLabel}
			</Button>
		</section>
	);
}
