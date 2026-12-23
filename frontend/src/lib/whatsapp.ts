import type { CartItem } from "./cart-store";
import { type CheckoutDetails, PAYMENT_METHOD_LABELS } from "./checkout";
import { formatCupCents, formatPriceCents } from "./format";

/** `"5.000 CUP ($12.50 USD)"`, o solo USD si no hay tasa. */
function formatMoney(cents: number, rate: number | null) {
	const usd = `${formatPriceCents(cents)} USD`;
	return rate ? `${formatCupCents(cents, rate)} (${usd})` : usd;
}

/**
 * Crea el texto del pedido que se envía por WhatsApp con todos los productos,
 * cantidades, precios unitarios, subtotales por línea y total. Si se pasan
 * los datos de entrega, se añaden al final para que el comercio pueda
 * despachar sin preguntas adicionales. Con `rate` (CUP por USD de elTOQUE)
 * los importes van en CUP con el USD de referencia y se indica la tasa usada.
 */
export function createWhatsAppOrderMessage(
	items: readonly CartItem[],
	details?: CheckoutDetails,
	rate: number | null = null,
) {
	const itemCount = items.reduce((total, item) => total + item.quantity, 0);
	const totalCents = items.reduce(
		(total, item) => total + item.unitPriceCents * item.quantity,
		0,
	);

	const lines = ["Hola, quiero hacer un pedido en Boommarket:", ""];

	if (items.length === 0) {
		lines.push("Mi carrito está vacío.");
		return lines.join("\n");
	}

	for (const item of items) {
		const lineTotalCents = item.unitPriceCents * item.quantity;
		lines.push(`• ${item.quantity} × ${item.name}`);
		lines.push(
			`  ${formatMoney(item.unitPriceCents, rate)} c/u — ${formatMoney(lineTotalCents, rate)}`,
		);
	}

	lines.push("");
	lines.push(`Artículos: ${itemCount}`);
	lines.push(`Total: ${formatMoney(totalCents, rate)}`);
	if (rate) {
		lines.push(`Tasa elTOQUE: 1 USD = ${rate} CUP`);
	}
	lines.push("");
	if (details) {
		lines.push(`Nombre: ${details.name.trim()}`);
		lines.push(`Entrega en: ${details.address.trim()}`);
		lines.push(`Pago: ${PAYMENT_METHOD_LABELS[details.paymentMethod]}`);
		const notes = details.notes.trim();
		if (notes) {
			lines.push(`Nota: ${notes}`);
		}
	} else {
		lines.push("Entrega y forma de pago: a coordinar.");
	}
	lines.push("¡Gracias!");

	return lines.join("\n");
}

function normalizeWhatsAppNumber(phoneNumber: string) {
	return phoneNumber.replace(/\D/g, "");
}

/**
 * Genera el enlace `wa.me` con el mensaje del pedido ya codificado.
 * Si `VITE_WHATSAPP_NUMBER` no está configurado, abre WhatsApp para elegir contacto.
 */
export function createWhatsAppOrderUrl(
	items: readonly CartItem[],
	details?: CheckoutDetails,
	rate: number | null = null,
	phoneNumber = import.meta.env.VITE_WHATSAPP_NUMBER ?? "",
) {
	const number = normalizeWhatsAppNumber(phoneNumber);
	const message = encodeURIComponent(
		createWhatsAppOrderMessage(items, details, rate),
	);
	const baseUrl = number ? `https://wa.me/${number}` : "https://wa.me/";
	return `${baseUrl}?text=${message}`;
}
