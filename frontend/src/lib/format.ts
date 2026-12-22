export const STORE_LOCALE = "es-MX";
export const STORE_CURRENCY = "MXN";

const priceFormatter = new Intl.NumberFormat(STORE_LOCALE, {
	style: "currency",
	currency: STORE_CURRENCY,
});

export function formatPrice(value: number) {
	return priceFormatter.format(value);
}

export function formatPriceCents(cents: number) {
	return formatPrice(cents / 100);
}
