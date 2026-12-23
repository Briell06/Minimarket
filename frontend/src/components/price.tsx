import type * as React from "react";
import { formatCup, formatPrice } from "#/lib/format";
import { useUsdToCup } from "#/lib/queries";
import { cn } from "#/lib/utils";

const sizeClasses = {
	sm: { main: "text-sm", sub: "text-[11px]" },
	md: { main: "text-base sm:text-xl", sub: "text-xs" },
	lg: { main: "text-xl", sub: "text-xs" },
	xl: { main: "text-3xl tracking-[-0.02em]", sub: "text-sm" },
	"2xl": { main: "text-4xl tracking-[-0.02em] sm:text-5xl", sub: "text-sm" },
} as const;

export interface PriceProps
	extends Omit<React.ComponentProps<"span">, "children"> {
	/** Precio en USD (como lo guarda la API). */
	usd: number;
	size?: keyof typeof sizeClasses;
	/** Precio tachado (precio original de una oferta): sin línea secundaria. */
	strikethrough?: boolean;
	/** Oculta la línea secundaria en USD. */
	hideUsd?: boolean;
	align?: "start" | "end";
}

/**
 * Precio en CUP (tasa que fija el admin) con el USD de referencia debajo. Si no hay
 * tasa disponible, muestra solo el USD.
 */
export function Price({
	usd,
	size = "md",
	strikethrough = false,
	hideUsd = false,
	align = "start",
	className,
	...props
}: PriceProps) {
	const rate = useUsdToCup();
	const classes = sizeClasses[size];
	const usdLabel = `${formatPrice(usd)} USD`;

	if (strikethrough) {
		return (
			<span
				className={cn(
					"text-muted-foreground tabular-nums line-through",
					className,
				)}
				{...props}
			>
				{rate ? formatCup(usd, rate) : usdLabel}
			</span>
		);
	}

	return (
		<span
			className={cn(
				"inline-flex flex-col leading-none",
				align === "end" ? "items-end text-right" : "items-start",
				className,
			)}
			{...props}
		>
			<span
				className={cn(
					"font-display font-bold text-foreground tabular-nums",
					classes.main,
				)}
			>
				{rate ? formatCup(usd, rate) : usdLabel}
			</span>
			{rate && !hideUsd && (
				<span
					className={cn(
						"mt-1 font-sans font-medium text-muted-foreground tabular-nums",
						classes.sub,
					)}
				>
					{usdLabel}
				</span>
			)}
		</span>
	);
}
