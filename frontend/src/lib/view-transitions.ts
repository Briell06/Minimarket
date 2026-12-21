import type { CSSProperties } from "react";

export const PRODUCT_IMAGE_VIEW_TRANSITION_CLASS = "product-image";
const PRODUCT_THUMBNAIL_VIEW_TRANSITION_CLASS = "product-thumbnail";

export function productImageTransitionStyle(productId: string): CSSProperties {
	return {
		viewTransitionName: `product-image-${productId}`,
		viewTransitionClass: PRODUCT_IMAGE_VIEW_TRANSITION_CLASS,
	};
}

export function productThumbnailTransitionStyle(
	productId: string,
	imageId: string,
): CSSProperties {
	return {
		viewTransitionName: `product-thumbnail-${productId}-${imageId}`,
		viewTransitionClass: PRODUCT_THUMBNAIL_VIEW_TRANSITION_CLASS,
	};
}
