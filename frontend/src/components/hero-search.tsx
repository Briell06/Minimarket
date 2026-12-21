import { useForm } from "@tanstack/react-form";
import { useNavigate } from "@tanstack/react-router";
import { SearchIcon } from "lucide-react";
import { z } from "zod";
import { emptyProductSearch } from "#/lib/product-search";
import { cn } from "#/lib/utils";
import { Field, FieldError, FieldGroup, FieldLabel } from "./ui/field";
import {
	InputGroup,
	InputGroupAddon,
	InputGroupButton,
	InputGroupInput,
} from "./ui/input-group";

const heroSearchSchema = z.object({
	search: z
		.string()
		.trim()
		.min(1, { error: "Escribe qué producto quieres buscar." })
		.max(80, { error: "La búsqueda no puede superar los 80 caracteres." }),
});

interface HeroSearchProps {
	className?: string;
}

export function HeroSearch({ className }: HeroSearchProps) {
	const navigate = useNavigate();
	const form = useForm({
		defaultValues: { search: "" },
		validators: { onSubmit: heroSearchSchema },
		onSubmit: async ({ value }) => {
			const { search } = heroSearchSchema.parse(value);

			await navigate({
				to: "/productos",
				search: { ...emptyProductSearch, search },
			});
		},
	});

	const id = "hero-product-search";

	return (
		<search
			aria-label="Buscar productos"
			className={cn("w-full max-w-xl", className)}
		>
			<form
				onSubmit={(event) => {
					event.preventDefault();
					void form.handleSubmit();
				}}
			>
				<FieldGroup className="gap-0">
					<form.Field name="search">
						{(field) => {
							const errorId = `${id}-error`;
							const errors = field.state.meta.errors.map((error) => ({
								message: typeof error === "string" ? error : error?.message,
							}));
							const isInvalid = errors.some((error) => Boolean(error.message));

							return (
								<Field
									data-invalid={isInvalid || undefined}
									className="relative gap-2"
								>
									<FieldLabel
										htmlFor={id}
										className="text-sm font-semibold text-primary-foreground"
									>
										Busca en el catálogo
									</FieldLabel>
									<InputGroup className="h-14 rounded-lg border-transparent bg-background shadow-lg">
										<InputGroupAddon align="inline-start" aria-hidden="true">
											<SearchIcon className="size-5 text-muted-foreground" />
										</InputGroupAddon>
										<InputGroupInput
											id={id}
											name={field.name}
											type="search"
											value={field.state.value}
											placeholder="Ej. aguacate, arroz, pan..."
											autoComplete="off"
											enterKeyHint="search"
											className="h-full text-base text-foreground placeholder:text-muted-foreground/75"
											aria-invalid={isInvalid}
											aria-describedby={isInvalid ? errorId : undefined}
											onBlur={field.handleBlur}
											onChange={(event) =>
												field.handleChange(event.target.value)
											}
										/>
										<InputGroupAddon align="inline-end">
											<form.Subscribe selector={(state) => state.isSubmitting}>
												{(isSubmitting) => (
													<InputGroupButton
														type="submit"
														variant="accent"
														size="sm"
														className="h-11 rounded-md px-5 text-sm font-semibold"
														disabled={isSubmitting}
													>
														Buscar
													</InputGroupButton>
												)}
											</form.Subscribe>
										</InputGroupAddon>
									</InputGroup>
									<FieldError
										id={errorId}
										errors={errors}
										className="pointer-events-none absolute inset-x-0 top-full z-10 mt-2 shadow-lg"
									/>
								</Field>
							);
						}}
					</form.Field>
				</FieldGroup>
			</form>
		</search>
	);
}
