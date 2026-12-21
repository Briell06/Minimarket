const priceFormatter = new Intl.NumberFormat("es-MX", {
	style: "currency",
	currency: "MXN",
});

export function formatPrice(value: number) {
	return priceFormatter.format(value);
}

export function formatPriceCents(cents: number) {
	return formatPrice(cents / 100);
}
