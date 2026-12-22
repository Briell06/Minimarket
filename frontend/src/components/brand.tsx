import { Link } from "@tanstack/react-router";
import { cn } from "#/lib/utils";

export interface BrandProps {
	variant?: "header" | "footer";
	className?: string;
}

const brandLinkClassName =
	"inline-flex min-h-11 shrink-0 items-baseline rounded-sm text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground focus-visible:ring-offset-4 focus-visible:ring-offset-primary";

const brandWordmarkClassName = {
	header: {
		primary:
			"font-display text-[1.7rem] leading-none font-bold tracking-[-0.06em]",
		secondary:
			"-ml-0.5 text-[1.05rem] leading-none font-extrabold tracking-[-0.055em]",
	},
	footer: {
		primary: "font-display text-3xl leading-none font-bold tracking-[-0.06em]",
		secondary:
			"-ml-0.5 text-lg leading-none font-extrabold tracking-[-0.055em]",
	},
} as const;

export function Brand({ variant = "header", className }: BrandProps) {
	const wordmark = brandWordmarkClassName[variant];

	return (
		<Link
			to="/"
			aria-label="Boommarket, ir al inicio"
			className={cn(brandLinkClassName, className)}
		>
			<span className={wordmark.primary}>Boom</span>
			<span className={wordmark.secondary}>market</span>
		</Link>
	);
}
