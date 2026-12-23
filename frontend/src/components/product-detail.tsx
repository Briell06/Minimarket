import { CheckIcon, MessageCircleIcon, ShieldCheckIcon, ShoppingBagIcon } from "lucide-react";
import { useState } from "react";
import { useAddedFeedback } from "#/hooks/use-added-feedback";
import { useIsDesktop } from "#/hooks/use-is-desktop";
import type { Product } from "#/lib/api-types";
import { MAX_CART_ITEM_QUANTITY, useCartStore } from "#/lib/cart-store";
import { formatCup, formatPrice } from "#/lib/format";
import { emptyProductSearch } from "#/lib/product-search";
import { useUsdToCup } from "#/lib/queries";
import { cn } from "#/lib/utils";
import { Breadcrumbs } from "./breadcrumbs";
import { Price } from "./price";
import { ProductGallery } from "./product-gallery";
import { QuantityStepper } from "./quantity-stepper";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";

export interface ProductDetailProps {
  product: Product;
}

export function ProductDetail({ product }: ProductDetailProps) {
  const images = product.images;
  const [selectedImageId, setSelectedImageId] = useState(images[0]?.id ?? "");
  const [quantity, setQuantity] = useState(1);
  const { added, markAdded, resetAdded } = useAddedFeedback();
  const addItem = useCartStore((state) => state.addItem);
  const isDesktop = useIsDesktop();
  const usdToCupRate = useUsdToCup();

  const selectedImage = images.find((image) => image.id === selectedImageId) ?? images[0];
  const displayPrice = product.basePrice;
  const originalPrice = product.originalPrice;
  const hasDiscount = originalPrice !== undefined && originalPrice > displayPrice;
  const discountPercent = hasDiscount
    ? Math.round(((originalPrice - displayPrice) / originalPrice) * 100)
    : 0;

  function handleQuantityChange(nextQuantity: number) {
    setQuantity(nextQuantity);
    resetAdded();
  }

  function handleAddToCart() {
    addItem(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        unitPriceCents: Math.round(displayPrice * 100),
        imageUrl: selectedImage?.thumbUrl ?? selectedImage?.url ?? null,
      },
      quantity,
    );
    markAdded();
  }

  return (
    <article className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8 lg:py-14">
      <Breadcrumbs
        className="mb-5 sm:mb-7"
        items={[
          { label: "Inicio", to: "/" },
          {
            label: "Productos",
            to: "/productos",
            search: emptyProductSearch,
          },
          { label: product.name },
        ]}
      />

      <div className="grid gap-8 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:items-start lg:gap-10 xl:grid-cols-[minmax(0,32rem)_minmax(0,1fr)] xl:gap-14">
        <ProductGallery
          product={product}
          images={images}
          selectedImage={selectedImage}
          onSelectImage={setSelectedImageId}
        />

        <div className="flex flex-col gap-6 lg:sticky lg:top-28 lg:self-start">
          <div className="flex flex-col gap-4">
            {hasDiscount && (
              <Badge
                style={
                  isDesktop ? { viewTransitionName: `discount-badge-${product.id}` } : undefined
                }
                className="w-fit border border-primary/10 bg-discount px-3 py-1 text-xs font-bold text-foreground hover:bg-discount"
              >
                Oferta
              </Badge>
            )}

            <h1
              style={isDesktop ? { viewTransitionName: `name-${product.id}` } : undefined}
              className="text-balance font-display text-4xl leading-[0.98] font-bold tracking-[-0.035em] text-foreground sm:text-5xl xl:text-[3.5rem]"
            >
              {product.name}
            </h1>
            <p className="max-w-prose text-pretty text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
              {product.description || "Un producto seleccionado para ti."}
            </p>
          </div>

          <div
            className={cn(
              "rounded-2xl border border-border/70 px-5 py-4",
              hasDiscount ? "bg-discount/45" : "bg-card/75",
            )}
          >
            <div className="flex flex-wrap items-end gap-x-3 gap-y-2">
              <Price
                usd={displayPrice}
                size="2xl"
                style={isDesktop ? { viewTransitionName: `price-${product.id}` } : undefined}
              />
              {hasDiscount && originalPrice !== undefined && (
                <>
                  <Price
                    usd={originalPrice}
                    strikethrough
                    style={
                      isDesktop
                        ? { viewTransitionName: `original-price-${product.id}` }
                        : undefined
                    }
                    className="pb-0.5 text-lg"
                  />
                  <Badge className="mb-1 bg-primary text-primary-foreground hover:bg-primary">
                    -{discountPercent}%
                  </Badge>
                </>
              )}
            </div>
            {hasDiscount && originalPrice !== undefined && (
              <p className="mt-2 text-sm font-semibold text-success">
                Ahorras{" "}
                {usdToCupRate
                  ? formatCup(originalPrice - displayPrice, usdToCupRate)
                  : `${formatPrice(originalPrice - displayPrice)} USD`}
              </p>
            )}
          </div>

          <div className="rounded-3xl border border-primary/15 bg-card p-4 sm:p-5">
            <div className="grid gap-4 sm:grid-cols-[11rem_minmax(0,1fr)] sm:items-end">
              <QuantityStepper
                style={isDesktop ? { viewTransitionName: `quantity-${product.id}` } : undefined}
                value={quantity}
                min={1}
                max={MAX_CART_ITEM_QUANTITY}
                legend="Cantidad"
                onChange={handleQuantityChange}
              />

              <Button
                type="button"
                variant="accent"
                size="xl"
                style={
                  isDesktop ? { viewTransitionName: `add-to-cart-${product.id}` } : undefined
                }
                className="min-h-12 w-full text-base font-semibold shadow-[0_14px_26px_-18px_rgba(156,87,30,0.9)]"
                onClick={handleAddToCart}
              >
                {added ? (
                  <>
                    <CheckIcon data-icon="inline-start" aria-hidden="true" />
                    Añadido al carrito
                  </>
                ) : (
                  <>
                    <ShoppingBagIcon data-icon="inline-start" aria-hidden="true" />
                    Añadir al carrito
                  </>
                )}
              </Button>
            </div>

            <p aria-live="polite" className="min-h-5 pt-2 text-sm font-semibold text-success">
              {added ? "Producto añadido al carrito." : null}
            </p>
          </div>

          <div className="grid gap-4 border-t border-border/60 pt-5 sm:grid-cols-2">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-success/15 text-success">
                <MessageCircleIcon className="size-4" aria-hidden="true" />
              </span>
              <p className="text-sm leading-6 text-muted-foreground">
                <span className="font-semibold text-foreground">Compra por WhatsApp</span>
                <br />
                Confirmamos disponibilidad y entrega al instante.
              </p>
            </div>
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-warning/30 text-foreground">
                <ShieldCheckIcon className="size-4" aria-hidden="true" />
              </span>
              <p className="text-sm leading-6 text-muted-foreground">
                <span className="font-semibold text-foreground">Selección cuidada</span>
                <br />
                Productos revisados antes de llegar a tus manos.
              </p>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
