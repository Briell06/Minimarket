import type * as React from "react";
import { cn } from "#/lib/utils";
import { Field, FieldDescription, FieldError, FieldLabel } from "../ui/field";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";

interface BaseFieldProps {
	id: string;
	label: React.ReactNode;
	error?: string;
	hint?: React.ReactNode;
	className?: string;
}

export function AdminTextField({
	id,
	label,
	error,
	hint,
	className,
	multiline = false,
	...inputProps
}: BaseFieldProps & { multiline?: boolean } & Omit<
		React.ComponentProps<"input"> & React.ComponentProps<"textarea">,
		"id" | "className"
	>) {
	const errorId = `${id}-error`;
	const hintId = `${id}-hint`;
	const describedBy = error ? errorId : hint ? hintId : undefined;
	const shared = {
		id,
		"aria-invalid": Boolean(error),
		"aria-describedby": describedBy,
		className: "bg-background",
	};

	return (
		<Field
			data-invalid={error ? true : undefined}
			className={cn("gap-2", className)}
		>
			<FieldLabel htmlFor={id}>{label}</FieldLabel>
			{multiline ? (
				<Textarea
					{...(inputProps as React.ComponentProps<"textarea">)}
					{...shared}
				/>
			) : (
				<Input
					{...(inputProps as React.ComponentProps<"input">)}
					{...shared}
					className="h-10 bg-background"
				/>
			)}
			{error ? (
				<FieldError id={errorId} className="p-0">
					{error}
				</FieldError>
			) : hint ? (
				<FieldDescription id={hintId}>{hint}</FieldDescription>
			) : null}
		</Field>
	);
}

/** Convierte los issues de Zod en `{ campo: mensaje }` (primer error por campo). */
export function zodFieldErrors(
	issues: ReadonlyArray<{ path: PropertyKey[]; message: string }>,
) {
	const errors: Record<string, string> = {};
	for (const issue of issues) {
		const key = String(issue.path[0] ?? "");
		if (key && !errors[key]) {
			errors[key] = issue.message;
		}
	}
	return errors;
}
