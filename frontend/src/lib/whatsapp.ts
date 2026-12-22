import type { CartItem } from "./cart-store";
import { formatPriceCents } from "./format";

/**
 * Crea el texto del pedido que se envía por WhatsApp con todos los productos,
 * cantidades, precios unitarios, subtotales por línea y total.
 */
export function createWhatsAppOrderMessage(items: readonly CartItem[]) {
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
			`  ${formatPriceCents(item.unitPriceCents)} c/u — ${formatPriceCents(lineTotalCents)}`,
		);
	}

	lines.push("");
	lines.push(`Artículos: ${itemCount}`);
	lines.push(`Total: ${formatPriceCents(totalCents)} MXN`);
	lines.push("");
	lines.push("Entrega y forma de pago: a coordinar.");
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
	phoneNumber = import.meta.env.VITE_WHATSAPP_NUMBER ?? "",
) {
	const number = normalizeWhatsAppNumber(phoneNumber);
	const message = encodeURIComponent(createWhatsAppOrderMessage(items));
	const baseUrl = number ? `https://wa.me/${number}` : "https://wa.me/";
	return `${baseUrl}?text=${message}`;
}
