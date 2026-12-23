import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { type CheckoutDetails, emptyCheckoutDetails } from "./checkout";

export const CHECKOUT_STORAGE_KEY = "boommarket-checkout";

interface CheckoutState {
	details: CheckoutDetails;
	saveDetails: (details: CheckoutDetails) => void;
}

/**
 * Recuerda los datos de entrega del cliente en este navegador para que no
 * tenga que escribirlos en cada pedido.
 */
export const useCheckoutStore = create<CheckoutState>()(
	persist(
		(set) => ({
			details: emptyCheckoutDetails,
			saveDetails: (details) => set({ details }),
		}),
		{
			name: CHECKOUT_STORAGE_KEY,
			version: 1,
			storage: createJSONStorage(() => localStorage),
			partialize: (state) => ({ details: state.details }),
			merge: (persisted, current) => ({
				...current,
				details: {
					...emptyCheckoutDetails,
					...(persisted as Partial<CheckoutState> | undefined)?.details,
				},
			}),
			skipHydration: true,
		},
	),
);
