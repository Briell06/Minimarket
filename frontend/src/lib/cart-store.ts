import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export const CART_STORAGE_KEY = "boommarket-cart";
export const CART_STORAGE_VERSION = 2;
export const MAX_CART_ITEM_QUANTITY = 20;

export interface CartItem {
	productId: string;
	slug: string;
	name: string;
	unitPriceCents: number;
	imageUrl: string | null;
	quantity: number;
}

export type AddCartItemInput = Omit<CartItem, "quantity">;

interface CartState {
	items: CartItem[];
	hydrated: boolean;
	markHydrated: () => void;
	addItem: (item: AddCartItemInput, quantity?: number) => void;
	removeItem: (productId: string) => void;
	setItemQuantity: (productId: string, quantity: number) => void;
	incrementItem: (productId: string) => void;
	decrementItem: (productId: string) => void;
	clearCart: () => void;
}

function clampQuantity(quantity: number) {
	if (!Number.isFinite(quantity)) {
		return 1;
	}
	return Math.min(Math.max(Math.trunc(quantity), 1), MAX_CART_ITEM_QUANTITY);
}

export const useCartStore = create<CartState>()(
	persist(
		(set) => ({
			items: [],
			hydrated: false,
			markHydrated: () => set({ hydrated: true }),
			addItem: (item, quantity = 1) =>
				set((state) => {
					const existing = state.items.find(
						(cartItem) => cartItem.productId === item.productId,
					);
					const nextQuantity = clampQuantity(
						(existing?.quantity ?? 0) + quantity,
					);

					if (existing) {
						return {
							items: state.items.map((cartItem) =>
								cartItem.productId === item.productId
									? { ...cartItem, ...item, quantity: nextQuantity }
									: cartItem,
							),
						};
					}

					return {
						items: [
							...state.items,
							{ ...item, quantity: clampQuantity(quantity) },
						],
					};
				}),
			removeItem: (productId) =>
				set((state) => ({
					items: state.items.filter((item) => item.productId !== productId),
				})),
			setItemQuantity: (productId, quantity) =>
				set((state) => {
					const existing = state.items.find(
						(item) => item.productId === productId,
					);
					if (!existing) {
						return state;
					}

					if (quantity <= 0) {
						return {
							items: state.items.filter((item) => item.productId !== productId),
						};
					}

					const nextQuantity = clampQuantity(quantity);
					return {
						items: state.items.map((item) =>
							item.productId === productId
								? { ...item, quantity: nextQuantity }
								: item,
						),
					};
				}),
			incrementItem: (productId) =>
				set((state) => {
					const existing = state.items.find(
						(item) => item.productId === productId,
					);
					if (!existing) {
						return state;
					}

					return {
						items: state.items.map((item) =>
							item.productId === productId
								? {
										...item,
										quantity: clampQuantity(item.quantity + 1),
									}
								: item,
						),
					};
				}),
			decrementItem: (productId) =>
				set((state) => {
					const existing = state.items.find(
						(item) => item.productId === productId,
					);
					if (!existing) {
						return state;
					}

					if (existing.quantity <= 1) {
						return {
							items: state.items.filter((item) => item.productId !== productId),
						};
					}

					return {
						items: state.items.map((item) =>
							item.productId === productId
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
			migrate: (persistedState, version) => {
				if (version < CART_STORAGE_VERSION) {
					return { items: [] };
				}
				return persistedState as { items: CartItem[] };
			},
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

export const selectCartItemByProductId =
	(productId: string) => (state: CartState) =>
		state.items.find((item) => item.productId === productId);

export function useCartItemCount() {
	return useCartStore(selectCartItemCount);
}

export function useCartTotalCents() {
	return useCartStore(selectCartTotalCents);
}
