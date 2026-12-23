import { usdToCup } from "./exchange-rate";

/** Los precios se guardan en USD; en la tienda se muestran también en CUP. */
export const STORE_CURRENCY = "USD";

const usdFormatter = new Intl.NumberFormat("en-US", {
	style: "currency",
	currency: "USD",
});

// "de-DE" agrupa con punto también los números de 4 cifras ("4.680"); "es-ES"
// no lo hace ("4680" pero "12.500"), lo que se ve inconsistente en una lista.
const cupFormatter = new Intl.NumberFormat("de-DE", {
	maximumFractionDigits: 0,
});

/** `12.5` → `"$12.50"` */
export function formatPrice(value: number) {
	return usdFormatter.format(value);
}

export function formatPriceCents(cents: number) {
	return formatPrice(cents / 100);
}

/** `12.5` USD con tasa 400 → `"5.000 CUP"` */
export function formatCup(usd: number, rate: number) {
	return `${cupFormatter.format(usdToCup(usd, rate))} CUP`;
}

export function formatCupCents(cents: number, rate: number) {
	return formatCup(cents / 100, rate);
}
