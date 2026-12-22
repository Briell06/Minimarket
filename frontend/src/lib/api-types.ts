import { z } from "zod";

export const compositionItemSchema = z.object({
	fiber: z.string(),
	percent: z.number().int(),
});

export const testItemSchema = z.object({
	name: z.string(),
	method: z.string(),
	result: z.string(),
});

export const premiumDetailsSchema = z.object({
	tagline: z.string(),
	composition: z.array(compositionItemSchema),
	fabricWeightGsm: z.number().int().nullable(),
	origin: z.string(),
	care: z.array(z.string()),
	tests: z.array(testItemSchema),
	story: z.string(),
	limitedUnits: z.number().int().nullable(),
});

export const productVariantSchema = z.object({
	id: z.string(),
	size: z.string(),
	color: z.string(),
	sku: z.string().nullable(),
	priceOverride: z.number().nullable(),
	price: z.number(),
	stockQuantity: z.number().int(),
	isActive: z.boolean(),
});

export const productImageSchema = z.object({
	id: z.string(),
	url: z.string(),
	thumbUrl: z.string().optional(),
	contentType: z.string(),
	sizeBytes: z.number().int(),
	sortOrder: z.number().int(),
	altText: z.string(),
	variantId: z.string().nullable(),
});

export const productSchema = z.object({
	id: z.string(),
	slug: z.string(),
	name: z.string(),
	description: z.string(),
	basePrice: z.number(),
	originalPrice: z.number().optional(),
	published: z.boolean(),
	isPremium: z.boolean(),
	premiumRank: z.number().int().nullable(),
	sessionId: z.string().nullable(),
	premium: premiumDetailsSchema.nullable(),
	createdAt: z.string(),
	updatedAt: z.string(),
	variants: z.array(productVariantSchema),
	images: z.array(productImageSchema),
});

export const productListResponseSchema = z.object({
	items: z.array(productSchema),
	total: z.number().int(),
	page: z.number().int(),
	pageSize: z.number().int(),
	hasMore: z.boolean(),
});

export const premiumResponseSchema = z.object({
	items: z.array(productSchema),
});

export const catalogSessionSchema = z.object({
	id: z.string(),
	slug: z.string(),
	name: z.string(),
	description: z.string(),
	sortOrder: z.number().int(),
	visible: z.boolean(),
	backgroundImage: z.string().nullable(),
	productCount: z.number().int(),
	createdAt: z.string(),
	updatedAt: z.string(),
});

export const healthResponseSchema = z.object({
	status: z.string(),
	database: z.string(),
});

export const orderItemSchema = z.object({
	name: z.string(),
	size: z.string(),
	color: z.string(),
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
	isPremium: z.boolean(),
	premiumRank: z.number().int().nullable(),
	createdAt: z.string(),
	updatedAt: z.string(),
	variants: z.array(z.never()),
	images: z.array(z.never()),
});

export const createVariantResponseSchema = z.object({
	id: z.string(),
	productId: z.string(),
});

export const uploadImageResponseSchema = z.object({
	id: z.string(),
	blobKey: z.string(),
	thumbKey: z.string().nullable(),
	contentType: z.string(),
	sizeBytes: z.number().int(),
	sortOrder: z.number().int(),
});

export const createSessionResponseSchema = z.object({
	id: z.string(),
	slug: z.string(),
});

export const sessionBackgroundResponseSchema = z.object({
	backgroundImage: z.string(),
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

export type CompositionItem = z.infer<typeof compositionItemSchema>;
export type TestItem = z.infer<typeof testItemSchema>;
export type PremiumDetails = z.infer<typeof premiumDetailsSchema>;
export type ProductVariant = z.infer<typeof productVariantSchema>;
export type ProductImage = z.infer<typeof productImageSchema>;
export type Product = z.infer<typeof productSchema>;
export type ProductListResponse = z.infer<typeof productListResponseSchema>;
export type PremiumResponse = z.infer<typeof premiumResponseSchema>;
export type CatalogSession = z.infer<typeof catalogSessionSchema>;
export type HealthResponse = z.infer<typeof healthResponseSchema>;
export type OrderItem = z.infer<typeof orderItemSchema>;
export type OrderStatus = z.infer<typeof orderStatusSchema>;
export type Order = z.infer<typeof orderSchema>;
export type LoginResponse = z.infer<typeof loginResponseSchema>;
export type CreateProductResponse = z.infer<typeof createProductResponseSchema>;
export type CreateVariantResponse = z.infer<typeof createVariantResponseSchema>;
export type UploadImageResponse = z.infer<typeof uploadImageResponseSchema>;
export type CreateSessionResponse = z.infer<typeof createSessionResponseSchema>;
export type SessionBackgroundResponse = z.infer<
	typeof sessionBackgroundResponseSchema
>;
export type GenerateThumbsResponse = z.infer<
	typeof generateThumbsResponseSchema
>;
export type ReprocessStatus = z.infer<typeof reprocessStatusSchema>;

export const productTierSchema = z.enum(["normal", "premium"]);

export const productFiltersSchema = z.object({
	search: z.string().optional(),
	size: z.string().optional(),
	color: z.string().optional(),
	session: z.union([z.string(), z.array(z.string())]).optional(),
	page: z.number().int().optional(),
	pageSize: z.number().int().optional(),
	tier: productTierSchema.optional(),
	offers: z.boolean().optional(),
});

export type ProductTier = z.infer<typeof productTierSchema>;
export type ProductFilters = z.infer<typeof productFiltersSchema>;
export type ProductListFilters = Omit<ProductFilters, "page">;

export interface NormalizedProductListFilters {
	search?: string;
	size?: string;
	color?: string;
	session?: string;
	pageSize: number;
	tier?: ProductTier;
	offers?: boolean;
}

export interface NormalizedProductFilters extends NormalizedProductListFilters {
	page: number;
}

export const orderLineInputSchema = z.object({
	variantId: z.string().min(1),
	quantity: z.number().int().min(1).max(20),
});

export const createOrderInputSchema = z.object({
	customerName: z.string().trim().min(1),
	customerPhone: z.string().trim().min(1),
	deliveryAddress: z.string().trim().min(1),
	notes: z.string().nullable().optional(),
	items: z.array(orderLineInputSchema).min(1).max(50),
});

export const premiumInputSchema = z.object({
	tagline: z.string().nullable().optional(),
	composition: z.array(compositionItemSchema).nullable().optional(),
	fabricWeightGsm: z.number().int().positive().nullable().optional(),
	origin: z.string().nullable().optional(),
	care: z.array(z.string()).nullable().optional(),
	tests: z.array(testItemSchema).nullable().optional(),
	story: z.string().nullable().optional(),
	limitedUnits: z.number().int().nonnegative().nullable().optional(),
});

export const productInputSchema = z.object({
	name: z.string().trim().min(1),
	description: z.string().nullable().optional(),
	slug: z.string().nullable().optional(),
	basePrice: z.number().nonnegative(),
	originalPrice: z.number().nullable().optional(),
	published: z.boolean(),
	isPremium: z.boolean().optional(),
	premiumRank: z.number().int().nullable().optional(),
	premium: premiumInputSchema.nullable().optional(),
});

export const variantInputSchema = z.object({
	size: z.string().trim().min(1),
	color: z.string().trim().min(1),
	sku: z.string().nullable().optional(),
	priceOverride: z.number().nullable().optional(),
	isActive: z.boolean(),
});

export const sessionInputSchema = z.object({
	name: z.string().trim().min(1),
	description: z.string().nullable().optional(),
	slug: z.string().nullable().optional(),
	sortOrder: z.number().int().optional(),
	visible: z.boolean().optional(),
});

export type OrderLineInput = z.infer<typeof orderLineInputSchema>;
export type CreateOrderInput = z.infer<typeof createOrderInputSchema>;
export type PremiumInput = z.infer<typeof premiumInputSchema>;
export type ProductInput = z.infer<typeof productInputSchema>;
export type VariantInput = z.infer<typeof variantInputSchema>;
export type SessionInput = z.infer<typeof sessionInputSchema>;
