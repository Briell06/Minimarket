import type { CSSProperties } from "react";
import { flushSync } from "react-dom";

export const PRODUCT_IMAGE_VIEW_TRANSITION_CLASS = "product-image";

export type ProductViewTransitionPart =
	| "discount-badge"
	| "name"
	| "price"
	| "original-price"
	| "quantity"
	| "add-to-cart";

export function reduceMotionPreferred() {
	return (
		typeof window !== "undefined" &&
		window.matchMedia("(prefers-reduced-motion: reduce)").matches
	);
}

function supportsViewTransitionTypes() {
	return (
		typeof CSS !== "undefined" &&
		typeof CSS.supports === "function" &&
		CSS.supports("selector(:active-view-transition-type(a))")
	);
}

export interface RunViewTransitionOptions {
	/** Transition types consumed by `:active-view-transition-type()` in CSS. */
	types?: string[];
}

/**
 * Ejecuta un cambio de estado dentro de una View Transition del navegador.
 * `flushSync` garantiza que React actualice el DOM antes de capturar el estado
 * nuevo; si el navegador no soporta la API o el usuario prefiere no ver
 * animaciones, el cambio se aplica directamente.
 */
export function runViewTransition(
	update: () => void,
	options: RunViewTransitionOptions = {},
) {
	if (
		typeof document === "undefined" ||
		typeof document.startViewTransition !== "function" ||
		reduceMotionPreferred()
	) {
		update();
		return;
	}

	let updateApplied = false;
	const applyUpdate = () => {
		if (updateApplied) {
			return;
		}
		updateApplied = true;
		flushSync(update);
	};

	try {
		const types = options.types?.filter(Boolean);
		const transition =
			types && types.length > 0 && supportsViewTransitionTypes()
				? document.startViewTransition({
						update: applyUpdate,
						types,
					})
				: document.startViewTransition(applyUpdate);
		transition.updateCallbackDone.catch(() => {});
		transition.finished.catch(() => {});
	} catch {
		applyUpdate();
	}
}

export function productImageTransitionStyle(productId: string): CSSProperties {
	return {
		viewTransitionName: `product-image-${productId}`,
		viewTransitionClass: PRODUCT_IMAGE_VIEW_TRANSITION_CLASS,
	};
}

export function productTransitionStyle(
	productId: string,
	part: ProductViewTransitionPart,
): CSSProperties {
	return { viewTransitionName: `${part}-${productId}` };
}
