import { useUser } from "@clerk/tanstack-react-start";
import { useForm } from "@tanstack/react-form";
import { useEffect } from "react";
import { selectCartItems, useCartStore } from "#/lib/cart-store";
import {
	type CheckoutDetails,
	checkoutFormSchema,
	PAYMENT_METHOD_LABELS,
	PAYMENT_METHODS,
	type PaymentMethod,
} from "#/lib/checkout";
import { useCheckoutStore } from "#/lib/checkout-store";
import { useUsdToCup } from "#/lib/queries";
import { createWhatsAppOrderUrl } from "#/lib/whatsapp";
import { Button } from "./ui/button";
import {
	Field,
	FieldDescription,
	FieldError,
	FieldGroup,
	FieldLabel,
} from "./ui/field";
import { Input } from "./ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "./ui/select";
import { Textarea } from "./ui/textarea";
import { WhatsAppIcon } from "./whatsapp-icon";

type FieldErrors = Array<{ message?: string }>;

function toFieldErrors(errors: unknown[]): FieldErrors {
	return errors.map((error) => ({
		message:
			typeof error === "string"
				? error
				: (error as { message?: string } | undefined)?.message,
	}));
}

export interface CheckoutFormProps {
	disabled?: boolean;
}

export function CheckoutForm({ disabled = false }: CheckoutFormProps) {
	const items = useCartStore(selectCartItems);
	const savedDetails = useCheckoutStore((state) => state.details);
	const saveDetails = useCheckoutStore((state) => state.saveDetails);
	const { isLoaded: userLoaded, user } = useUser();
	const rate = useUsdToCup();

	const form = useForm({
		defaultValues: savedDetails,
		validators: { onBlur: checkoutFormSchema, onSubmit: checkoutFormSchema },
		onSubmit: ({ value }) => {
			const details: CheckoutDetails = checkoutFormSchema.parse(value);
			saveDetails(details);
			window.open(
				createWhatsAppOrderUrl(items, details, rate),
				"_blank",
				"noopener,noreferrer",
			);
		},
	});

	// Si el cliente inició sesión y aún no tenemos su nombre, lo precargamos.
	useEffect(() => {
		const fullName = user?.fullName?.trim();
		if (userLoaded && fullName && !form.getFieldValue("name").trim()) {
			form.setFieldValue("name", fullName, { dontUpdateMeta: true });
		}
	}, [form, user, userLoaded]);

	return (
		<form
			noValidate
			aria-label="Datos de entrega"
			onSubmit={(event) => {
				event.preventDefault();
				event.stopPropagation();
				void form.handleSubmit();
			}}
			className="flex flex-col gap-5"
		>
			<FieldGroup className="gap-4">
				<form.Field name="name">
					{(field) => {
						const errors = toFieldErrors(field.state.meta.errors);
						const isInvalid = field.state.meta.isTouched && errors.length > 0;
						const errorId = "checkout-name-error";
						return (
							<Field data-invalid={isInvalid || undefined} className="gap-2">
								<FieldLabel htmlFor="checkout-name">Nombre</FieldLabel>
								<Input
									id="checkout-name"
									name={field.name}
									value={field.state.value}
									autoComplete="name"
									className="h-11 bg-background"
									aria-invalid={isInvalid}
									aria-describedby={isInvalid ? errorId : undefined}
									onBlur={field.handleBlur}
									onChange={(event) => field.handleChange(event.target.value)}
								/>
								{isInvalid && (
									<FieldError id={errorId} errors={errors} className="p-0" />
								)}
							</Field>
						);
					}}
				</form.Field>

				<form.Field name="address">
					{(field) => {
						const errors = toFieldErrors(field.state.meta.errors);
						const isInvalid = field.state.meta.isTouched && errors.length > 0;
						const errorId = "checkout-address-error";
						const hintId = "checkout-address-hint";
						return (
							<Field data-invalid={isInvalid || undefined} className="gap-2">
								<FieldLabel htmlFor="checkout-address">
									Dirección o referencia
								</FieldLabel>
								<Textarea
									id="checkout-address"
									name={field.name}
									value={field.state.value}
									rows={2}
									autoComplete="street-address"
									placeholder="Calle, número, colonia o un punto de referencia"
									className="bg-background"
									aria-invalid={isInvalid}
									aria-describedby={isInvalid ? errorId : hintId}
									onBlur={field.handleBlur}
									onChange={(event) => field.handleChange(event.target.value)}
								/>
								{isInvalid ? (
									<FieldError id={errorId} errors={errors} className="p-0" />
								) : (
									<FieldDescription id={hintId}>
										Así sabremos a dónde llevar tu pedido.
									</FieldDescription>
								)}
							</Field>
						);
					}}
				</form.Field>

				<form.Field name="paymentMethod">
					{(field) => {
						const errors = toFieldErrors(field.state.meta.errors);
						const isInvalid = field.state.meta.isTouched && errors.length > 0;
						const errorId = "checkout-payment-error";
						return (
							<Field data-invalid={isInvalid || undefined} className="gap-2">
								<FieldLabel htmlFor="checkout-payment">
									Método de pago
								</FieldLabel>
								<Select
									name={field.name}
									value={field.state.value}
									onValueChange={(value) =>
										field.handleChange(value as PaymentMethod)
									}
									onOpenChange={(open) => {
										if (!open) field.handleBlur();
									}}
								>
									<SelectTrigger
										id="checkout-payment"
										className="h-11 w-full bg-background data-[size=default]:h-11"
										aria-invalid={isInvalid}
										aria-describedby={isInvalid ? errorId : undefined}
									>
										<SelectValue placeholder="Elige cómo pagar" />
									</SelectTrigger>
									<SelectContent>
										{PAYMENT_METHODS.map((method) => (
											<SelectItem key={method} value={method}>
												{PAYMENT_METHOD_LABELS[method]}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
								{isInvalid && (
									<FieldError id={errorId} errors={errors} className="p-0" />
								)}
							</Field>
						);
					}}
				</form.Field>

				<form.Field name="notes">
					{(field) => {
						const errors = toFieldErrors(field.state.meta.errors);
						const isInvalid = field.state.meta.isTouched && errors.length > 0;
						const errorId = "checkout-notes-error";
						return (
							<Field data-invalid={isInvalid || undefined} className="gap-2">
								<FieldLabel htmlFor="checkout-notes">
									Nota{" "}
									<span className="font-normal text-muted-foreground">
										(opcional)
									</span>
								</FieldLabel>
								<Textarea
									id="checkout-notes"
									name={field.name}
									value={field.state.value}
									rows={2}
									placeholder="Horario preferido, timbre, cambio para billete…"
									className="bg-background"
									aria-invalid={isInvalid}
									aria-describedby={isInvalid ? errorId : undefined}
									onBlur={field.handleBlur}
									onChange={(event) => field.handleChange(event.target.value)}
								/>
								{isInvalid && (
									<FieldError id={errorId} errors={errors} className="p-0" />
								)}
							</Field>
						);
					}}
				</form.Field>
			</FieldGroup>

			<form.Subscribe selector={(state) => state.isSubmitting}>
				{(isSubmitting) => (
					<Button
						type="submit"
						variant="accent"
						size="xl"
						className="w-full font-semibold"
						disabled={disabled || isSubmitting}
					>
						<WhatsAppIcon data-icon="inline-start" className="size-4" />
						Comprar por WhatsApp
					</Button>
				)}
			</form.Subscribe>
		</form>
	);
}
