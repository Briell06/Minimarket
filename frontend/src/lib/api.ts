import { createServerOnlyFn } from "@tanstack/react-start";
import type { z } from "zod";
import { productsPath } from "./api-filters";
import type {
	CreateOrderInput,
	OrderStatus,
	ProductFilters,
	ProductInput,
	SessionInput,
	VariantInput,
} from "./api-types";
import {
	catalogSessionSchema,
	createProductResponseSchema,
	createSessionResponseSchema,
	createVariantResponseSchema,
	generateThumbsResponseSchema,
	healthResponseSchema,
	loginResponseSchema,
	orderSchema,
	premiumResponseSchema,
	productListResponseSchema,
	productSchema,
	reprocessStatusSchema,
	sessionBackgroundResponseSchema,
	uploadImageResponseSchema,
} from "./api-types";

const getApiBaseUrl = createServerOnlyFn(
	() => process.env.API_BASE_URL ?? "http://localhost:8080/api",
);

export class ApiError extends Error {
	readonly status: number;
	readonly payload: unknown;

	constructor(message: string, status: number, payload?: unknown) {
		super(message);
		this.name = "ApiError";
		this.status = status;
		this.payload = payload;
	}
}

export class ApiContractError extends Error {
	readonly issues: unknown;

	constructor(issues: unknown) {
		super("La respuesta del servidor no coincide con el contrato esperado.");
		this.name = "ApiContractError";
		this.issues = issues;
	}
}

interface RequestOptions {
	method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
	token?: string;
	body?: unknown;
	signal?: AbortSignal;
}

function normalizeBaseUrl(baseUrl: string) {
	return baseUrl.trim().replace(/\/+$/, "") || "http://localhost:8080/api";
}

async function parsePayload(response: Response) {
	const text = await response.text();
	if (!text) {
		return null;
	}

	try {
		return JSON.parse(text) as unknown;
	} catch {
		return text;
	}
}

function errorMessage(payload: unknown, status: number) {
	if (typeof payload === "string" && payload.trim()) {
		return payload;
	}
	if (payload && typeof payload === "object") {
		if ("request" in payload && typeof payload.request === "string") {
			return payload.request;
		}
		if ("error" in payload && typeof payload.error === "string") {
			return payload.error;
		}
	}
	return `La solicitud falló con el estado ${status}.`;
}

function parseContract<T>(schema: z.ZodType<T>, payload: unknown): T {
	const result = schema.safeParse(payload);
	if (!result.success) {
		throw new ApiContractError(result.error.issues);
	}
	return result.data;
}

export function createApiClient(baseUrl = getApiBaseUrl()) {
	const apiBaseUrl = normalizeBaseUrl(baseUrl);
	const endpoint = (path: string) => `${apiBaseUrl}${path}`;

	async function send(path: string, options: RequestOptions = {}) {
		const isFormData = options.body instanceof FormData;
		const headers: Record<string, string> = {
			Accept: "application/json",
			...(options.body !== undefined && !isFormData
				? { "Content-Type": "application/json" }
				: {}),
			...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
		};

		let response: Response;
		try {
			response = await fetch(endpoint(path), {
				method: options.method ?? "GET",
				headers,
				body:
					options.body === undefined
						? undefined
						: isFormData
							? (options.body as FormData)
							: JSON.stringify(options.body),
				signal: options.signal,
			});
		} catch (error) {
			if (error instanceof Error && error.name === "AbortError") {
				throw error;
			}
			throw new ApiError("No se pudo conectar con el servidor.", 0, error);
		}

		if (!response.ok) {
			const payload = await parsePayload(response);
			throw new ApiError(
				errorMessage(payload, response.status),
				response.status,
				payload,
			);
		}
		return response;
	}

	async function request<T>(
		path: string,
		schema: z.ZodType<T>,
		options?: RequestOptions,
	): Promise<T> {
		const response = await send(path, options);
		return parseContract(schema, await parsePayload(response));
	}

	async function requestVoid(
		path: string,
		options?: RequestOptions,
	): Promise<void> {
		await send(path, options);
	}

	return {
		health: () => request("/health", healthResponseSchema),
		products: (filters: ProductFilters = {}) =>
			request(productsPath(filters), productListResponseSchema),
		product: (id: string) =>
			request(`/products/${encodeURIComponent(id)}`, productSchema),
		sessions: () => request("/sessions", catalogSessionSchema.array()),
		premium: () => request("/premium", premiumResponseSchema),
		order: (input: CreateOrderInput) =>
			request("/orders", orderSchema, { method: "POST", body: input }),

		login: (password: string) =>
			request("/auth/login", loginResponseSchema, {
				method: "POST",
				body: { password },
			}),
		logout: (token?: string) =>
			requestVoid("/auth/logout", { method: "POST", token, body: {} }),

		adminProducts: (token: string) =>
			request("/admin/products", productSchema.array(), { token }),
		createProduct: (token: string, input: ProductInput) =>
			request("/admin/products", createProductResponseSchema, {
				method: "POST",
				token,
				body: input,
			}),
		updateProduct: (token: string, id: string, input: ProductInput) =>
			requestVoid(`/admin/products/${encodeURIComponent(id)}`, {
				method: "PUT",
				token,
				body: input,
			}),
		deleteProduct: (token: string, id: string) =>
			requestVoid(`/admin/products/${encodeURIComponent(id)}`, {
				method: "DELETE",
				token,
			}),
		setProductSession: (token: string, id: string, sessionId: string | null) =>
			requestVoid(`/admin/products/${encodeURIComponent(id)}/session`, {
				method: "PATCH",
				token,
				body: { sessionId },
			}),

		saveVariant: (token: string, productId: string, input: VariantInput) =>
			request(
				`/admin/products/${encodeURIComponent(productId)}/variants`,
				createVariantResponseSchema,
				{ method: "POST", token, body: input },
			),
		updateVariant: (
			token: string,
			productId: string,
			variantId: string,
			input: VariantInput,
		) =>
			requestVoid(
				`/admin/products/${encodeURIComponent(productId)}/variants/${encodeURIComponent(variantId)}`,
				{ method: "PUT", token, body: input },
			),
		deleteVariant: (token: string, productId: string, variantId: string) =>
			requestVoid(
				`/admin/products/${encodeURIComponent(productId)}/variants/${encodeURIComponent(variantId)}`,
				{ method: "DELETE", token },
			),

		uploadImage: (token: string, productId: string, form: FormData) =>
			request(
				`/admin/products/${encodeURIComponent(productId)}/images`,
				uploadImageResponseSchema,
				{ method: "POST", token, body: form },
			),
		reorderImages: (token: string, productId: string, ids: string[]) =>
			requestVoid(`/admin/products/${encodeURIComponent(productId)}/images`, {
				method: "PATCH",
				token,
				body: { ids },
			}),
		setImageAlt: (
			token: string,
			productId: string,
			imageId: string,
			altText: string,
		) =>
			requestVoid(
				`/admin/products/${encodeURIComponent(productId)}/images/${encodeURIComponent(imageId)}`,
				{ method: "PATCH", token, body: { altText } },
			),
		deleteImage: (token: string, productId: string, imageId: string) =>
			requestVoid(
				`/admin/products/${encodeURIComponent(productId)}/images/${encodeURIComponent(imageId)}`,
				{ method: "DELETE", token },
			),
		generateThumbs: (token: string) =>
			request("/admin/images/generate-thumbs", generateThumbsResponseSchema, {
				method: "POST",
				token,
				body: {},
			}),
		reprocessStatus: (token: string) =>
			request("/admin/images/reprocess", reprocessStatusSchema, { token }),
		startReprocess: (token: string) =>
			request("/admin/images/reprocess", reprocessStatusSchema, {
				method: "POST",
				token,
				body: {},
			}),

		adminSessions: (token: string) =>
			request("/admin/sessions", catalogSessionSchema.array(), { token }),
		createSession: (token: string, input: SessionInput) =>
			request("/admin/sessions", createSessionResponseSchema, {
				method: "POST",
				token,
				body: input,
			}),
		updateSession: (token: string, id: string, input: SessionInput) =>
			requestVoid(`/admin/sessions/${encodeURIComponent(id)}`, {
				method: "PUT",
				token,
				body: input,
			}),
		deleteSession: (token: string, id: string) =>
			requestVoid(`/admin/sessions/${encodeURIComponent(id)}`, {
				method: "DELETE",
				token,
			}),
		uploadSessionBackground: (token: string, id: string, form: FormData) =>
			request(
				`/admin/sessions/${encodeURIComponent(id)}/background`,
				sessionBackgroundResponseSchema,
				{ method: "POST", token, body: form },
			),
		deleteSessionBackground: (token: string, id: string) =>
			requestVoid(`/admin/sessions/${encodeURIComponent(id)}/background`, {
				method: "DELETE",
				token,
			}),

		adminOrders: (token: string) =>
			request("/admin/orders", orderSchema.array(), { token }),
		deleteOrder: (token: string, id: string) =>
			requestVoid(`/admin/orders/${encodeURIComponent(id)}`, {
				method: "DELETE",
				token,
			}),
		setStatus: (token: string, id: string, status: OrderStatus) =>
			requestVoid(`/admin/orders/${encodeURIComponent(id)}/status`, {
				method: "PATCH",
				token,
				body: { status },
			}),
	};
}

export const api = createApiClient();
export type ApiClient = ReturnType<typeof createApiClient>;
