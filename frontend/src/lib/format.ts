const priceFormatter = new Intl.NumberFormat("es-MX", {
	style: "currency",
	currency: "MXN",
});

export function formatPrice(value: number) {
	return priceFormatter.format(value);
}
