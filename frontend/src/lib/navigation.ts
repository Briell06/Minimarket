import { emptyProductSearch } from "./product-search";

export const navigationItems = [
	{ label: "Inicio", to: "/" },
	{ label: "Productos", to: "/productos", search: emptyProductSearch },
	{
		label: "Ofertas",
		to: "/productos",
		search: { ...emptyProductSearch, ofertas: true },
	},
	{ label: "Categorías", to: "/categorias" },
] as const;

export type NavigationItem = (typeof navigationItems)[number];
