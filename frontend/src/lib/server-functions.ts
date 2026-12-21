import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { api } from "./api";
import {
	createOrderInputSchema,
	orderStatusSchema,
	productFiltersSchema,
	productInputSchema,
	sessionInputSchema,
	variantInputSchema,
} from "./api-types";

const idSchema = z.string().min(1);
const tokenSchema = z.string().min(1);

export const getHealth = createServerFn({ method: "GET" }).handler(() =>
	api.health(),
);

export const getProducts = createServerFn({ method: "GET" })
	.validator(productFiltersSchema)
	.handler(({ data }) => api.products(data));

export const getProduct = createServerFn({ method: "GET" })
	.validator(z.object({ id: idSchema }))
	.handler(({ data }) => api.product(data.id));

export const getSessions = createServerFn({ method: "GET" }).handler(() =>
	api.sessions(),
);

export const getPremiumProducts = createServerFn({ method: "GET" }).handler(
	() => api.premium(),
);

export const createOrder = createServerFn({ method: "POST" })
	.validator(createOrderInputSchema)
	.handler(({ data }) => api.order(data));

export const loginAdmin = createServerFn({ method: "POST" })
	.validator(z.object({ password: z.string() }))
	.handler(({ data }) => api.login(data.password));

export const logoutAdmin = createServerFn({ method: "POST" })
	.validator(z.object({ token: tokenSchema.optional() }))
	.handler(({ data }) => api.logout(data.token));

export const getAdminProducts = createServerFn({ method: "GET" })
	.validator(z.object({ token: tokenSchema }))
	.handler(({ data }) => api.adminProducts(data.token));

export const createProduct = createServerFn({ method: "POST" })
	.validator(z.object({ token: tokenSchema, input: productInputSchema }))
	.handler(({ data }) => api.createProduct(data.token, data.input));

export const updateProduct = createServerFn({ method: "POST" })
	.validator(
		z.object({ token: tokenSchema, id: idSchema, input: productInputSchema }),
	)
	.handler(({ data }) => api.updateProduct(data.token, data.id, data.input));

export const deleteProduct = createServerFn({ method: "POST" })
	.validator(z.object({ token: tokenSchema, id: idSchema }))
	.handler(({ data }) => api.deleteProduct(data.token, data.id));

export const setProductSession = createServerFn({ method: "POST" })
	.validator(
		z.object({
			token: tokenSchema,
			id: idSchema,
			sessionId: idSchema.nullable(),
		}),
	)
	.handler(({ data }) =>
		api.setProductSession(data.token, data.id, data.sessionId),
	);

export const createVariant = createServerFn({ method: "POST" })
	.validator(
		z.object({
			token: tokenSchema,
			productId: idSchema,
			input: variantInputSchema,
		}),
	)
	.handler(({ data }) =>
		api.saveVariant(data.token, data.productId, data.input),
	);

export const updateVariant = createServerFn({ method: "POST" })
	.validator(
		z.object({
			token: tokenSchema,
			productId: idSchema,
			variantId: idSchema,
			input: variantInputSchema,
		}),
	)
	.handler(({ data }) =>
		api.updateVariant(data.token, data.productId, data.variantId, data.input),
	);

export const deleteVariant = createServerFn({ method: "POST" })
	.validator(
		z.object({ token: tokenSchema, productId: idSchema, variantId: idSchema }),
	)
	.handler(({ data }) =>
		api.deleteVariant(data.token, data.productId, data.variantId),
	);

function validateFormData(data: FormData) {
	if (!(data instanceof FormData)) {
		throw new Error("Se esperaba un formulario multipart.");
	}
	return data;
}

function takeFormString(form: FormData, key: string) {
	const value = form.get(key);
	if (typeof value !== "string" || !value) {
		throw new Error(`Falta el campo ${key}.`);
	}
	form.delete(key);
	return value;
}

export const uploadProductImage = createServerFn({ method: "POST" })
	.validator(validateFormData)
	.handler(({ data }) => {
		const token = takeFormString(data, "token");
		const productId = takeFormString(data, "productId");
		return api.uploadImage(token, productId, data);
	});

export const reorderProductImages = createServerFn({ method: "POST" })
	.validator(
		z.object({
			token: tokenSchema,
			productId: idSchema,
			ids: z.array(idSchema),
		}),
	)
	.handler(({ data }) =>
		api.reorderImages(data.token, data.productId, data.ids),
	);

export const updateProductImageAlt = createServerFn({ method: "POST" })
	.validator(
		z.object({
			token: tokenSchema,
			productId: idSchema,
			imageId: idSchema,
			altText: z.string().max(200),
		}),
	)
	.handler(({ data }) =>
		api.setImageAlt(data.token, data.productId, data.imageId, data.altText),
	);

export const deleteProductImage = createServerFn({ method: "POST" })
	.validator(
		z.object({ token: tokenSchema, productId: idSchema, imageId: idSchema }),
	)
	.handler(({ data }) =>
		api.deleteImage(data.token, data.productId, data.imageId),
	);

export const generateImageThumbnails = createServerFn({ method: "POST" })
	.validator(z.object({ token: tokenSchema }))
	.handler(({ data }) => api.generateThumbs(data.token));

export const getImageReprocessStatus = createServerFn({ method: "GET" })
	.validator(z.object({ token: tokenSchema }))
	.handler(({ data }) => api.reprocessStatus(data.token));

export const startImageReprocess = createServerFn({ method: "POST" })
	.validator(z.object({ token: tokenSchema }))
	.handler(({ data }) => api.startReprocess(data.token));

export const getAdminSessions = createServerFn({ method: "GET" })
	.validator(z.object({ token: tokenSchema }))
	.handler(({ data }) => api.adminSessions(data.token));

export const createSession = createServerFn({ method: "POST" })
	.validator(z.object({ token: tokenSchema, input: sessionInputSchema }))
	.handler(({ data }) => api.createSession(data.token, data.input));

export const updateSession = createServerFn({ method: "POST" })
	.validator(
		z.object({ token: tokenSchema, id: idSchema, input: sessionInputSchema }),
	)
	.handler(({ data }) => api.updateSession(data.token, data.id, data.input));

export const deleteSession = createServerFn({ method: "POST" })
	.validator(z.object({ token: tokenSchema, id: idSchema }))
	.handler(({ data }) => api.deleteSession(data.token, data.id));

export const uploadSessionBackground = createServerFn({ method: "POST" })
	.validator(validateFormData)
	.handler(({ data }) => {
		const token = takeFormString(data, "token");
		const sessionId = takeFormString(data, "sessionId");
		return api.uploadSessionBackground(token, sessionId, data);
	});

export const deleteSessionBackground = createServerFn({ method: "POST" })
	.validator(z.object({ token: tokenSchema, id: idSchema }))
	.handler(({ data }) => api.deleteSessionBackground(data.token, data.id));

export const getAdminOrders = createServerFn({ method: "GET" })
	.validator(z.object({ token: tokenSchema }))
	.handler(({ data }) => api.adminOrders(data.token));

export const deleteOrder = createServerFn({ method: "POST" })
	.validator(z.object({ token: tokenSchema, id: idSchema }))
	.handler(({ data }) => api.deleteOrder(data.token, data.id));

export const updateOrderStatus = createServerFn({ method: "POST" })
	.validator(
		z.object({ token: tokenSchema, id: idSchema, status: orderStatusSchema }),
	)
	.handler(({ data }) => api.setStatus(data.token, data.id, data.status));
