import { useForm } from "@tanstack/react-form";
import { Link, useNavigate } from "@tanstack/react-router";
import { MenuIcon, SearchIcon, ShoppingBasketIcon } from "lucide-react";
import type { MouseEventHandler } from "react";
import { useState } from "react";
import { z } from "zod";
import HeaderUser from "#/integrations/clerk/header-user";
import { useCartItemCount } from "#/lib/cart-store";
import { emptyProductSearch } from "#/lib/product-search";
import { cn } from "#/lib/utils";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "./ui/field";
import {
	InputGroup,
	InputGroupAddon,
	InputGroupButton,
	InputGroupInput,
} from "./ui/input-group";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetFooter,
	SheetHeader,
	SheetTitle,
	SheetTrigger,
} from "./ui/sheet";

const navigationItems = [
	{ label: "Inicio", to: "/" },
	{ label: "Productos", to: "/productos", search: emptyProductSearch },
	{
		label: "Ofertas",
		to: "/productos",
		search: { ...emptyProductSearch, ofertas: true },
	},
	{ label: "Colecciones", to: "/sesiones" },
] as const;

const searchFormSchema = z.object({
	search: z
		.string()
		.trim()
		.min(1, { error: "Escribe qué producto quieres buscar." })
		.max(80, { error: "La búsqueda no puede superar los 80 caracteres." }),
});

type NavigationItem = (typeof navigationItems)[number];

interface NavigationLinkProps {
	item: NavigationItem;
	className: string;
	activeClassName: string;
	onClick?: MouseEventHandler<HTMLAnchorElement>;
}

interface SearchFormProps {
	id: string;
	className?: string;
	onSubmitted?: () => void;
}

function Brand() {
	return (
		<Link
			to="/"
			aria-label="Boommarket, ir al inicio"
			className="inline-flex min-h-11 shrink-0 items-baseline rounded-sm text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground focus-visible:ring-offset-4 focus-visible:ring-offset-primary"
		>
			<span className="font-display text-[1.7rem] font-bold leading-none tracking-[-0.06em]">
				Boom
			</span>
			<span className="-ml-0.5 text-[1.05rem] font-extrabold leading-none tracking-[-0.055em]">
				market
			</span>
		</Link>
	);
}

function NavigationLink({
	item,
	className,
	activeClassName,
	onClick,
}: NavigationLinkProps) {
	const activeProps = { className: activeClassName };

	if (item.to === "/productos") {
		return (
			<Link
				to="/productos"
				search={item.search}
				activeOptions={{ includeSearch: true, explicitUndefined: true }}
				activeProps={activeProps}
				className={className}
				onClick={onClick}
			>
				{item.label}
			</Link>
		);
	}

	return (
		<Link
			to={item.to}
			activeOptions={{ exact: item.to === "/" }}
			activeProps={activeProps}
			className={className}
			onClick={onClick}
		>
			{item.label}
		</Link>
	);
}

function SearchForm({ id, className, onSubmitted }: SearchFormProps) {
	const navigate = useNavigate();
	const form = useForm({
		defaultValues: { search: "" },
		validators: { onSubmit: searchFormSchema },
		onSubmit: async ({ value }) => {
			const { search } = searchFormSchema.parse(value);

			onSubmitted?.();
			await navigate({
				to: "/productos",
				search: { ...emptyProductSearch, search },
			});
		},
	});

	return (
		<search className={cn("block w-full", className)}>
			<form
				onSubmit={(event) => {
					event.preventDefault();
					event.stopPropagation();
					void form.handleSubmit();
				}}
			>
				<FieldGroup className="gap-0">
					<form.Field name="search">
						{(field) => {
							const errorId = `${id}-error`;
							const errors = field.state.meta.errors.map((error) => ({
								message: typeof error === "string" ? error : error?.message,
							}));
							const isInvalid = errors.some((error) => Boolean(error.message));

							return (
								<Field
									data-invalid={isInvalid || undefined}
									className="relative"
								>
									<FieldLabel htmlFor={id} className="sr-only">
										Buscar productos
									</FieldLabel>
									<InputGroup className="h-14 xl:h-12">
										<InputGroupInput
											id={id}
											name={field.name}
											type="search"
											value={field.state.value}
											placeholder="¿Qué estás buscando?"
											autoComplete="off"
											enterKeyHint="search"
											aria-invalid={isInvalid}
											aria-describedby={isInvalid ? errorId : undefined}
											onBlur={field.handleBlur}
											onChange={(event) =>
												field.handleChange(event.target.value)
											}
										/>
										<InputGroupAddon align="inline-end">
											<form.Subscribe selector={(state) => state.isSubmitting}>
												{(isSubmitting) => (
													<InputGroupButton
														type="submit"
														size="icon-sm"
														className="size-11 xl:size-9"
														aria-label="Buscar productos"
														disabled={isSubmitting}
													>
														<SearchIcon
															data-icon="inline-start"
															aria-hidden="true"
														/>
													</InputGroupButton>
												)}
											</form.Subscribe>
										</InputGroupAddon>
									</InputGroup>
									<FieldError
										id={errorId}
										errors={errors}
										className="pointer-events-none absolute inset-x-0 top-full z-10 mt-2 shadow-lg"
									/>
								</Field>
							);
						}}
					</form.Field>
				</FieldGroup>
			</form>
		</search>
	);
}

export function Navbar() {
	const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
	const cartItemCount = useCartItemCount();
	const itemCount = Math.max(0, Math.floor(cartItemCount));
	const cartLabel =
		itemCount === 0
			? "Carrito, vacío"
			: `Carrito, ${itemCount} ${itemCount === 1 ? "producto" : "productos"}`;

	return (
		<header className="sticky top-0 z-40 border-b border-primary-foreground/15 bg-primary text-primary-foreground">
			<div className="mx-auto flex min-h-20 w-full max-w-7xl items-center gap-3 px-4 sm:px-6 lg:gap-4 lg:px-8 xl:gap-6">
				<Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
					<SheetTrigger asChild>
						<Button
							variant="header"
							size="icon-xl"
							className="lg:hidden"
							aria-label="Abrir menú de navegación"
						>
							<MenuIcon data-icon="inline-start" aria-hidden="true" />
						</Button>
					</SheetTrigger>
					<SheetContent side="left" className="w-[min(22rem,88vw)] gap-0 p-0">
						<SheetHeader className="items-start border-b px-6 py-5 text-left">
							<SheetTitle>Menú</SheetTitle>
							<SheetDescription>
								Busca en el catálogo o visita una sección.
							</SheetDescription>
						</SheetHeader>
						<div className="flex flex-1 flex-col gap-8 overflow-y-auto p-6">
							<SearchForm
								id="mobile-product-search"
								onSubmitted={() => setMobileMenuOpen(false)}
							/>
							<nav aria-label="Navegación móvil">
								<ul className="flex flex-col gap-2">
									{navigationItems.map((item) => (
										<li key={item.label}>
											<NavigationLink
												item={item}
												className="flex min-h-12 items-center rounded-md px-3 text-base font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
												activeClassName="bg-muted text-foreground"
												onClick={() => setMobileMenuOpen(false)}
											/>
										</li>
									))}
								</ul>
							</nav>
						</div>
						<SheetFooter className="border-t p-6">
							<p className="text-sm leading-6 text-muted-foreground">
								Elige tus productos y coordina tu compra por WhatsApp.
							</p>
						</SheetFooter>
					</SheetContent>
				</Sheet>

				<Brand />

				<nav aria-label="Navegación principal" className="hidden lg:block">
					<ul className="flex items-center gap-2 xl:gap-3">
						{navigationItems.map((item) => (
							<li key={item.label}>
								<NavigationLink
									item={item}
									className="inline-flex min-h-11 items-center rounded-sm px-3 text-sm font-semibold text-primary-foreground/80 transition-colors hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
									activeClassName="bg-primary-foreground/10 text-primary-foreground"
								/>
							</li>
						))}
					</ul>
				</nav>

				<div className="ml-auto flex items-center gap-2">
					<output aria-atomic="true" className="sr-only">
						{cartLabel}
					</output>
					<SearchForm
						id="desktop-product-search"
						className="hidden xl:block xl:w-60 2xl:w-72"
					/>
					<HeaderUser />
					<Button
						asChild
						variant="header-accent"
						size="icon-xl"
						className="relative sm:w-auto sm:px-4"
					>
						<Link to="/carrito" aria-label={cartLabel}>
							<ShoppingBasketIcon data-icon="inline-start" aria-hidden="true" />
							<span className="hidden sm:inline">Carrito</span>
							{itemCount > 0 && (
								<Badge
									variant="destructive"
									aria-hidden="true"
									className="pointer-events-none absolute -top-2 -right-2"
								>
									{itemCount > 99 ? "99+" : itemCount}
								</Badge>
							)}
						</Link>
					</Button>
				</div>
			</div>
		</header>
	);
}
