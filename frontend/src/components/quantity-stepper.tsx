import { MinusIcon, PlusIcon } from "lucide-react";
import { cn } from "#/lib/utils";
import { Button } from "./ui/button";

export interface QuantityStepperProps {
	value: number;
	style?: React.CSSProperties;
	max: number;
	legend: string;
	onChange: (value: number) => void;
	min?: number;
	variant?: "compact" | "default";
	decreaseLabel?: string;
	increaseLabel?: string;
	className?: string;
}

export function QuantityStepper({
	value,
	style,
	max,
	legend,
	onChange,
	min = 1,
	variant = "default",
	decreaseLabel = "Disminuir cantidad",
	increaseLabel = "Aumentar cantidad",
	className,
}: QuantityStepperProps) {
	const isCompact = variant === "compact";

	function updateValue(nextValue: number) {
		onChange(Math.min(max, Math.max(min, nextValue)));
	}

	return (
		<fieldset
			style={style}
			className={cn(
				"m-0 min-w-0 border-0 p-0",
				isCompact ? "" : "w-full",
				className,
			)}
		>
			<legend
				className={cn(
					"p-0",
					isCompact
						? "sr-only"
						: "mb-2 block w-full text-sm font-semibold text-foreground",
				)}
			>
				{legend}
			</legend>
			<div
				className={cn(
					"flex items-center overflow-hidden rounded-xl border border-border bg-background",
					isCompact ? "w-fit" : "w-full justify-between",
				)}
			>
				<Button
					type="button"
					variant="ghost"
					size="icon-xl"
					className={cn(!isCompact && "rounded-l-xl")}
					aria-label={decreaseLabel}
					disabled={value <= min}
					onClick={() => updateValue(value - 1)}
				>
					<MinusIcon aria-hidden="true" />
				</Button>
				<output
					aria-label={`Cantidad seleccionada: ${value}`}
					className={cn(
						"text-center text-sm font-semibold text-foreground",
						isCompact ? "min-w-8" : "min-w-10 flex-1 tabular-nums",
					)}
				>
					{value}
				</output>
				<Button
					type="button"
					variant="ghost"
					size="icon-xl"
					className={cn(!isCompact && "rounded-r-xl")}
					aria-label={increaseLabel}
					disabled={value >= max}
					onClick={() => updateValue(value + 1)}
				>
					<PlusIcon aria-hidden="true" />
				</Button>
			</div>
		</fieldset>
	);
}
