import { Link } from "@tanstack/react-router";
import { Trash2Icon } from "lucide-react";
import { flushSync } from "react-dom";
import { useIsDesktop } from "#/hooks/use-is-desktop";
import type { CartItem } from "#/lib/cart-store";
import { MAX_CART_ITEM_QUANTITY, useCartStore } from "#/lib/cart-store";
import { useTransitionStore } from "#/lib/transition-store";
import { Price } from "./price";
import { QuantityStepper } from "./quantity-stepper";
import { Button } from "./ui/button";

export interface CartItemRowProps {
  item: CartItem;
}

export function CartItemRow({ item }: CartItemRowProps) {
  const setItemQuantity = useCartStore((state) => state.setItemQuantity);
  const removeItem = useCartStore((state) => state.removeItem);
  const isActive = useTransitionStore((state) => state.productId === item.productId);
  const isDesktop = useIsDesktop();
  const hasNamedTransition = isActive && isDesktop;

  function handleProductLinkClick() {
    flushSync(() => {
      useTransitionStore.setState({ productId: item.productId });
    });
  }

  return (
    <li>
      <article className="flex gap-4 rounded-2xl border border-border/70 bg-card p-4 shadow-card sm:gap-5 sm:p-5">
        <Link
          to="/producto/$id"
          params={{ id: item.productId }}
          onClick={handleProductLinkClick}
          style={isActive ? { viewTransitionName: `image-${item.productId}` } : undefined}
          className="group relative block aspect-4/5 w-24 shrink-0 overflow-hidden rounded-xl bg-muted focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:w-28"
        >
          {item.imageUrl ? (
            <img
              src={item.imageUrl}
              alt={item.name}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
            />
          ) : (
            <span
              aria-hidden="true"
              className="flex h-full w-full items-center justify-center bg-linear-to-br from-secondary/30 to-muted font-display text-3xl font-bold text-primary/40"
            >
              {item.name.slice(0, 1)}
            </span>
          )}
        </Link>

        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <Link
                to="/producto/$id"
                params={{ id: item.productId }}
                onClick={handleProductLinkClick}
                className="rounded-sm font-display text-lg leading-snug font-bold text-foreground underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                style={hasNamedTransition ? { viewTransitionName: `name-${item.productId}` } : undefined}
              >
                {item.name}
              </Link>
              <p className="mt-1 flex items-baseline gap-1 text-sm text-muted-foreground">
                <Price usd={item.unitPriceCents / 100} size="sm" hideUsd className="[&>span]:font-sans [&>span]:font-medium [&>span]:text-muted-foreground" />
                <span>c/u</span>
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              style={
                hasNamedTransition
                  ? { viewTransitionName: `remove-from-cart-${item.productId}` }
                  : undefined
              }
              size="icon-xl"
              aria-label={`Quitar ${item.name} del carrito`}
              className="shrink-0 text-muted-foreground hover:text-destructive"
              onClick={() => removeItem(item.productId)}
            >
              <Trash2Icon aria-hidden="true" />
            </Button>
          </div>

          <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
            <QuantityStepper
              variant="compact"
              style={hasNamedTransition ? { viewTransitionName: `quantity-${item.productId}` } : undefined}
              value={item.quantity}
              min={1}
              max={MAX_CART_ITEM_QUANTITY}
              legend={`Cantidad de ${item.name}`}
              decreaseLabel={`Disminuir cantidad de ${item.name}`}
              increaseLabel={`Aumentar cantidad de ${item.name}`}
              onChange={(quantity) => setItemQuantity(item.productId, quantity)}
            />

            <Price
              usd={(item.unitPriceCents * item.quantity) / 100}
              size="lg"
              align="end"
              style={hasNamedTransition ? { viewTransitionName: `price-${item.productId}` } : undefined}
            />
          </div>
        </div>
      </article>
    </li>
  );
}
