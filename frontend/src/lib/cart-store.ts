import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export const CART_STORAGE_KEY = "boommarket-cart";
export const CART_STORAGE_VERSION = 1;
export const MAX_CART_ITEM_QUANTITY = 20;

export interface CartItem {
	productId: string;
	variantId: string;
	slug: string;
	name: string;
	size: string;
	color: string;
	unitPriceCents: number;
	imageUrl: string | null;
	stockQuantity: number | null;
	quantity: number;
}

export type AddCartItemInput = Omit<CartItem, "quantity">;

interface CartState {
	items: CartItem[];
	hydrated: boolean;
	markHydrated: () => void;
	addItem: (item: AddCartItemInput, quantity?: number) => void;
	removeItem: (variantId: string) => void;
	setItemQuantity: (variantId: string, quantity: number) => void;
	incrementItem: (variantId: string) => void;
	decrementItem: (variantId: string) => void;
	clearCart: () => void;
}

function maxQuantityFor(stockQuantity: number | null) {
	if (stockQuantity === null) {
		return MAX_CART_ITEM_QUANTITY;
	}
	return Math.min(
		MAX_CART_ITEM_QUANTITY,
		Math.max(0, Math.trunc(stockQuantity)),
	);
}

function clampQuantity(quantity: number, max: number) {
	if (!Number.isFinite(quantity)) {
		return 1;
	}
	return Math.min(Math.max(Math.trunc(quantity), 1), max);
}

export const useCartStore = create<CartState>()(
	persist(
		(set) => ({
			items: [],
			hydrated: false,
			markHydrated: () => set({ hydrated: true }),
			addItem: (item, quantity = 1) =>
				set((state) => {
					const max = maxQuantityFor(item.stockQuantity);
					if (max <= 0) {
						return state;
					}

					const existing = state.items.find(
						(cartItem) => cartItem.variantId === item.variantId,
					);
					const nextQuantity = clampQuantity(
						(existing?.quantity ?? 0) + quantity,
						max,
					);

					if (existing) {
						return {
							items: state.items.map((cartItem) =>
								cartItem.variantId === item.variantId
									? { ...cartItem, ...item, quantity: nextQuantity }
									: cartItem,
							),
						};
					}

					return {
						items: [
							...state.items,
							{ ...item, quantity: clampQuantity(quantity, max) },
						],
					};
				}),
			removeItem: (variantId) =>
				set((state) => ({
					items: state.items.filter((item) => item.variantId !== variantId),
				})),
			setItemQuantity: (variantId, quantity) =>
				set((state) => {
					const existing = state.items.find(
						(item) => item.variantId === variantId,
					);
					if (!existing) {
						return state;
					}

					if (quantity <= 0) {
						return {
							items: state.items.filter((item) => item.variantId !== variantId),
						};
					}

					const max = maxQuantityFor(existing.stockQuantity);
					const nextQuantity = clampQuantity(quantity, max);
					return {
						items: state.items.map((item) =>
							item.variantId === variantId
								? { ...item, quantity: nextQuantity }
								: item,
						),
					};
				}),
			incrementItem: (variantId) =>
				set((state) => {
					const existing = state.items.find(
						(item) => item.variantId === variantId,
					);
					if (!existing) {
						return state;
					}

					const max = maxQuantityFor(existing.stockQuantity);
					return {
						items: state.items.map((item) =>
							item.variantId === variantId
								? {
										...item,
										quantity: clampQuantity(item.quantity + 1, max),
									}
								: item,
						),
					};
				}),
			decrementItem: (variantId) =>
				set((state) => {
					const existing = state.items.find(
						(item) => item.variantId === variantId,
					);
					if (!existing) {
						return state;
					}

					if (existing.quantity <= 1) {
						return {
							items: state.items.filter((item) => item.variantId !== variantId),
						};
					}

					return {
						items: state.items.map((item) =>
							item.variantId === variantId
								? { ...item, quantity: item.quantity - 1 }
								: item,
						),
					};
				}),
			clearCart: () => set({ items: [] }),
		}),
		{
			name: CART_STORAGE_KEY,
			version: CART_STORAGE_VERSION,
			storage: createJSONStorage(() => localStorage),
			partialize: (state) => ({ items: state.items }),
			skipHydration: true,
			onRehydrateStorage: () => (state) => {
				state?.markHydrated();
			},
		},
	),
);

export const selectCartItems = (state: CartState) => state.items;

export const selectCartHydrated = (state: CartState) => state.hydrated;

export const selectCartItemCount = (state: CartState) =>
	state.items.reduce((total, item) => total + item.quantity, 0);

export const selectCartTotalCents = (state: CartState) =>
	state.items.reduce(
		(total, item) => total + item.unitPriceCents * item.quantity,
		0,
	);

export const selectCartItemByVariantId =
	(variantId: string) => (state: CartState) =>
		state.items.find((item) => item.variantId === variantId);

export function useCartItemCount() {
	return useCartStore(selectCartItemCount);
}

export function useCartTotalCents() {
	return useCartStore(selectCartTotalCents);
}
