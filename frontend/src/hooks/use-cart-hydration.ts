import { useEffect } from "react";
import { useCartStore } from "#/lib/cart-store";

export function useCartHydration() {
	useEffect(() => {
		if (useCartStore.persist.hasHydrated()) {
			useCartStore.getState().markHydrated();
			return;
		}
		void useCartStore.persist.rehydrate();
	}, []);
}
