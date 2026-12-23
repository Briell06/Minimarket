import { createServerOnlyFn } from "@tanstack/react-start";
import { z } from "zod";
import type { ExchangeRate } from "./exchange-rate";

/**
 * Tasa USD → CUP del mercado informal publicada por elTOQUE.
 *
 * La web pública de elTOQUE está detrás de un desafío de Cloudflare (no se
 * puede leer desde un servidor), así que se usa su API oficial, que exige un
 * token gratuito: https://tasas.eltoque.com
 *
 * Variables de entorno (solo servidor, sin prefijo VITE_):
 * - ELTOQUE_API_TOKEN: token de la API.
 * - USD_CUP_FALLBACK_RATE: tasa a usar si no hay token o la API falla.
 */

const ELTOQUE_URL = "https://tasas.eltoque.com/v1/trmi";
const CACHE_TTL_MS = 60 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 5000;

const eltoqueResponseSchema = z.object({
	tasas: z.object({ USD: z.coerce.number().positive() }).passthrough(),
});

let cached: (ExchangeRate & { fetchedAt: number }) | null = null;

function fallbackRate(): ExchangeRate | null {
	const value = Number(process.env.USD_CUP_FALLBACK_RATE);
	if (!Number.isFinite(value) || value <= 0) {
		return null;
	}
	return {
		usdToCup: value,
		source: "fallback",
		updatedAt: new Date().toISOString(),
	};
}

async function requestEltoque(token: string): Promise<ExchangeRate> {
	const response = await fetch(ELTOQUE_URL, {
		headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
		signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
	});
	if (!response.ok) {
		throw new Error(`elTOQUE respondió ${response.status}`);
	}
	const data = eltoqueResponseSchema.parse(await response.json());
	return {
		usdToCup: data.tasas.USD,
		source: "eltoque",
		updatedAt: new Date().toISOString(),
	};
}

async function loadUsdToCup(): Promise<ExchangeRate | null> {
	if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
		const { fetchedAt: _, ...rate } = cached;
		return rate;
	}

	const token = process.env.ELTOQUE_API_TOKEN?.trim();
	if (token) {
		try {
			const rate = await requestEltoque(token);
			cached = { ...rate, fetchedAt: Date.now() };
			return rate;
		} catch (error) {
			console.error(
				"[exchange-rate] No se pudo obtener la tasa de elTOQUE",
				error,
			);
			// Si ya teníamos una tasa real, es mejor que la de respaldo.
			if (cached) {
				const { fetchedAt: _, ...rate } = cached;
				return rate;
			}
		}
	}

	return fallbackRate();
}

/** Solo servidor: el token nunca llega al navegador. */
export const fetchUsdToCup = createServerOnlyFn(loadUsdToCup);
