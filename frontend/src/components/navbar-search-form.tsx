import { useForm } from "@tanstack/react-form";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { SearchIcon } from "lucide-react";
import {
	emptyProductSearch,
	productSearchFormSchema,
} from "#/lib/product-search";
import { cn } from "#/lib/utils";
import { Field, FieldError, FieldGroup, FieldLabel } from "./ui/field";
import {
	InputGroup,
	InputGroupAddon,
	InputGroupButton,
	InputGroupInput,
} from "./ui/input-group";

export interface NavbarSearchFormProps {
	id: string;
	className?: string;
	onSubmitted?: () => void;
}

export function NavbarSearchForm({
	id,
	className,
	onSubmitted,
}: NavbarSearchFormProps) {
	const navigate = useNavigate();
	const pathname = useRouterState({
		select: (state) => state.location.pathname,
	});
	const form = useForm({
		defaultValues: { search: "" },
		validators: { onSubmit: productSearchFormSchema },
		onSubmit: async ({ value }) => {
			const { search } = productSearchFormSchema.parse(value);

			onSubmitted?.();
			await navigate({
				to: "/productos",
				search: { ...emptyProductSearch, search },
				viewTransition: pathname === "/productos" ? false : undefined,
			});
		},
	});

	return (
		<search className={cn("block w-full", className)}>
			<form
				onSubmit={(event) => {
					event.preventDefault();
					event.stopPropagation();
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
									className="relative"
								>
									<FieldLabel htmlFor={id} className="sr-only">
										Buscar productos
									</FieldLabel>
									<InputGroup className="h-14 xl:h-12">
										<InputGroupInput
											id={id}
											name={field.name}
											type="search"
											value={field.state.value}
											placeholder="¿Qué estás buscando?"
											autoComplete="off"
											enterKeyHint="search"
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
														size="icon-sm"
														className="size-11 xl:size-9"
														aria-label="Buscar productos"
														disabled={isSubmitting}
													>
														<SearchIcon
															data-icon="inline-start"
															aria-hidden="true"
														/>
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
