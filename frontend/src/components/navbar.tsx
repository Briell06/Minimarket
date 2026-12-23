import { Link } from "@tanstack/react-router";
import { MenuIcon, ShoppingBasketIcon } from "lucide-react";
import { useState } from "react";
import { useIsDesktop } from "#/hooks/use-is-desktop";
import HeaderUser from "#/integrations/clerk/header-user";
import { useCartItemCount } from "#/lib/cart-store";
import { navigationItems } from "#/lib/navigation";
import { Brand } from "./brand";
import { NavbarSearchForm } from "./navbar-search-form";
import { NavigationLink } from "./navigation-link";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "./ui/sheet";

export function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const cartItemCount = useCartItemCount();
  const isDesktop = useIsDesktop();
  const itemCount = Math.max(0, Math.floor(cartItemCount));
  const cartLabel =
    itemCount === 0
      ? "Carrito, vacío"
      : `Carrito, ${itemCount} ${itemCount === 1 ? "producto" : "productos"}`;

  return (
    <header
      style={isDesktop ? { viewTransitionName: "site-header" } : undefined}
      className="pointer-events-none sticky top-0 z-100 h-0 overflow-visible px-3 pt-3 text-primary-foreground sm:px-4 lg:pt-4"
    >
      <div className="pointer-events-auto mx-auto flex min-h-16 w-full max-w-7xl items-center gap-3 rounded-2xl border border-primary-foreground/15 bg-primary/55 px-3 shadow-nav backdrop-blur-xl backdrop-saturate-150 supports-[not(backdrop-filter:blur(0))]:bg-primary/95 sm:px-4 lg:gap-4 lg:px-5 xl:gap-6">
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
              <SheetDescription>Busca en el catálogo o visita una sección.</SheetDescription>
            </SheetHeader>
            <div className="flex flex-1 flex-col gap-8 overflow-y-auto p-6">
              <NavbarSearchForm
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
          <NavbarSearchForm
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
