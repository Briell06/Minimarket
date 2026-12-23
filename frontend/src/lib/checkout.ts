import { z } from "zod";

export const PAYMENT_METHODS = [
	"efectivo",
	"transferencia",
	"tarjeta",
] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
	efectivo: "Efectivo",
	transferencia: "Transferencia",
	tarjeta: "Tarjeta al recibir",
};

export const checkoutFormSchema = z.object({
	name: z
		.string()
		.trim()
		.min(2, "Escribe tu nombre.")
		.max(60, "Máximo 60 caracteres."),
	address: z
		.string()
		.trim()
		.min(5, "Indica tu dirección o un punto de referencia.")
		.max(200, "Máximo 200 caracteres."),
	paymentMethod: z.enum(PAYMENT_METHODS, "Elige un método de pago."),
	notes: z.string().trim().max(300, "Máximo 300 caracteres."),
});

export type CheckoutDetails = z.infer<typeof checkoutFormSchema>;

export const emptyCheckoutDetails: CheckoutDetails = {
	name: "",
	address: "",
	paymentMethod: "efectivo",
	notes: "",
};
