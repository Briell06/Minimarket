import type { CSSProperties } from "react";
import { flushSync } from "react-dom";

export const PRODUCT_IMAGE_VIEW_TRANSITION_CLASS = "product-image";
const PRODUCT_THUMBNAIL_VIEW_TRANSITION_CLASS = "product-thumbnail";

export function reduceMotionPreferred() {
	return (
		typeof window !== "undefined" &&
		window.matchMedia("(prefers-reduced-motion: reduce)").matches
	);
}

/**
 * Ejecuta un cambio de estado dentro de una View Transition del navegador.
 * `flushSync` garantiza que React actualice el DOM antes de capturar el estado
 * nuevo; si el navegador no soporta la API o el usuario prefiere no ver
 * animaciones, el cambio se aplica directamente.
 */
export function runViewTransition(update: () => void) {
	if (
		typeof document === "undefined" ||
		typeof document.startViewTransition !== "function" ||
		reduceMotionPreferred()
	) {
		update();
		return;
	}

	try {
		const transition = document.startViewTransition(() => {
			flushSync(update);
		});
		transition.finished.catch(() => {});
	} catch {
		update();
	}
}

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
