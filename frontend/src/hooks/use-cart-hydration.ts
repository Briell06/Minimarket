import { useEffect } from "react";
import { useCartStore } from "#/lib/cart-store";
import { useCheckoutStore } from "#/lib/checkout-store";

export function useCartHydration() {
	useEffect(() => {
		// Los datos de entrega se hidratan antes que el carrito: el formulario
		// de pedido solo se monta cuando el carrito ya está hidratado.
		if (!useCheckoutStore.persist.hasHydrated()) {
			void useCheckoutStore.persist.rehydrate();
		}
		if (useCartStore.persist.hasHydrated()) {
			useCartStore.getState().markHydrated();
			return;
		}
		void useCartStore.persist.rehydrate();
	}, []);
}
