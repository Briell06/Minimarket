export interface ExchangeRate {
	/** Pesos cubanos (CUP) por 1 USD. */
	usdToCup: number;
	source: "eltoque" | "fallback";
	updatedAt: string;
}

/** Convierte USD a CUP redondeando al peso entero. */
export function usdToCup(usd: number, rate: number) {
	return Math.round(usd * rate);
}
