import { z } from "zod";

export const productImageSchema = z.object({
	id: z.string(),
	url: z.string(),
	thumbUrl: z.string().optional(),
	contentType: z.string(),
	sizeBytes: z.number().int(),
	sortOrder: z.number().int(),
	altText: z.string(),
});

export const productSchema = z.object({
	id: z.string(),
	slug: z.string(),
	name: z.string(),
	description: z.string(),
	basePrice: z.number(),
	originalPrice: z.number().optional(),
	published: z.boolean(),
	categoryId: z.string().nullable(),
	createdAt: z.string(),
	updatedAt: z.string(),
	images: z.array(productImageSchema),
});

export const productListResponseSchema = z.object({
	items: z.array(productSchema),
	total: z.number().int(),
	page: z.number().int(),
	pageSize: z.number().int(),
	hasMore: z.boolean(),
});

export const categorySchema = z.object({
	id: z.string(),
	slug: z.string(),
	name: z.string(),
	description: z.string(),
	imageUrl: z.string(),
	sortOrder: z.number().int(),
	visible: z.boolean(),
	productCount: z.number().int(),
	createdAt: z.string(),
	updatedAt: z.string(),
});

export const exchangeRateSchema = z.object({
	/** CUP por 1 USD que fija el admin; `null` = la tienda muestra solo USD. */
	usdToCup: z.number().positive().nullable(),
	updatedAt: z.string(),
});

export const healthResponseSchema = z.object({
	status: z.string(),
	database: z.string(),
});

export const orderItemSchema = z.object({
	name: z.string(),
	unitPrice: z.number(),
	quantity: z.number().int(),
	lineTotal: z.number(),
});

export const orderStatusSchema = z.enum([
	"Pending",
	"Confirmed",
	"Preparing",
	"Shipped",
	"Delivered",
	"Cancelled",
]);

export const orderSchema = z.object({
	id: z.string(),
	status: orderStatusSchema,
	customerName: z.string(),
	customerPhone: z.string(),
	deliveryAddress: z.string(),
	notes: z.string().nullable(),
	total: z.number(),
	createdAt: z.string(),
	updatedAt: z.string(),
	items: z.array(orderItemSchema),
});

export const loginResponseSchema = z.object({
	token: z.string(),
	expiresInHours: z.number().int(),
});

export const createProductResponseSchema = z.object({
	id: z.string(),
	slug: z.string(),
	name: z.string(),
	basePrice: z.number(),
	published: z.boolean(),
	createdAt: z.string(),
	updatedAt: z.string(),
	images: z.array(z.never()),
});

export const uploadImageResponseSchema = z.object({
	id: z.string(),
	blobKey: z.string(),
	thumbKey: z.string().nullable(),
	contentType: z.string(),
	sizeBytes: z.number().int(),
	sortOrder: z.number().int(),
});

export const createCategoryResponseSchema = z.object({
	id: z.string(),
	slug: z.string(),
});

export const generateThumbsResponseSchema = z.object({
	generadas: z.number().int(),
	existentes: z.number().int(),
	omitidas: z.number().int(),
});

export const reprocessStatusSchema = z.object({
	enCurso: z.boolean(),
	procesadas: z.number().int(),
	convertidas: z.number().int(),
	omitidas: z.number().int(),
	bytesAntes: z.number().int(),
	bytesDespues: z.number().int(),
});

export type ProductImage = z.infer<typeof productImageSchema>;
export type Product = z.infer<typeof productSchema>;
export type ProductListResponse = z.infer<typeof productListResponseSchema>;
export type Category = z.infer<typeof categorySchema>;
export type HealthResponse = z.infer<typeof healthResponseSchema>;
export type ExchangeRate = z.infer<typeof exchangeRateSchema>;
export type OrderItem = z.infer<typeof orderItemSchema>;
export type OrderStatus = z.infer<typeof orderStatusSchema>;
export type Order = z.infer<typeof orderSchema>;
export type LoginResponse = z.infer<typeof loginResponseSchema>;
export type CreateProductResponse = z.infer<typeof createProductResponseSchema>;
export type UploadImageResponse = z.infer<typeof uploadImageResponseSchema>;
export type CreateCategoryResponse = z.infer<
	typeof createCategoryResponseSchema
>;
export type GenerateThumbsResponse = z.infer<
	typeof generateThumbsResponseSchema
>;
export type ReprocessStatus = z.infer<typeof reprocessStatusSchema>;

export const productFiltersSchema = z.object({
	search: z.string().optional(),
	category: z.string().optional(),
	page: z.number().int().optional(),
	pageSize: z.number().int().optional(),
	offers: z.boolean().optional(),
});

export type ProductFilters = z.infer<typeof productFiltersSchema>;
export type ProductListFilters = Omit<ProductFilters, "page">;

export interface NormalizedProductListFilters {
	search?: string;
	category?: string;
	pageSize: number;
	offers?: boolean;
}

export interface NormalizedProductFilters extends NormalizedProductListFilters {
	page: number;
}

export const orderLineInputSchema = z.object({
	productId: z.string().min(1),
	quantity: z.number().int().min(1).max(20),
});

export const createOrderInputSchema = z.object({
	customerName: z.string().trim().min(1),
	customerPhone: z.string().trim().min(1),
	deliveryAddress: z.string().trim().min(1),
	notes: z.string().nullable().optional(),
	items: z.array(orderLineInputSchema).min(1).max(50),
});

export const productInputSchema = z.object({
	name: z.string().trim().min(1),
	description: z.string().nullable().optional(),
	slug: z.string().nullable().optional(),
	basePrice: z.number().nonnegative(),
	originalPrice: z.number().nullable().optional(),
	published: z.boolean(),
});

export const categoryInputSchema = z.object({
	name: z.string().trim().min(1),
	description: z.string().nullable().optional(),
	slug: z.string().nullable().optional(),
	imageUrl: z.string().nullable().optional(),
	sortOrder: z.number().int().optional(),
	visible: z.boolean().optional(),
});

export type OrderLineInput = z.infer<typeof orderLineInputSchema>;
export type CreateOrderInput = z.infer<typeof createOrderInputSchema>;
export type ProductInput = z.infer<typeof productInputSchema>;
export type CategoryInput = z.infer<typeof categoryInputSchema>;
