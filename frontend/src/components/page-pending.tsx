import type { ReactNode } from "react";

export interface PagePendingProps {
	children: ReactNode;
}

export function PagePending({ children }: PagePendingProps) {
	return (
		<section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
			<output className="block text-base text-muted-foreground">
				{children}
			</output>
		</section>
	);
}
