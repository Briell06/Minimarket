/** Convierte USD a CUP redondeando al peso entero. */
export function usdToCup(usd: number, rate: number) {
	return Math.round(usd * rate);
}
