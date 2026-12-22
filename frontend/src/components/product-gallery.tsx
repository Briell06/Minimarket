import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import type { Product, ProductImage } from "#/lib/api-types";
import { cn } from "#/lib/utils";
import { productImageTransitionStyle } from "#/lib/view-transitions";
import { Button } from "./ui/button";

export interface ProductGalleryProps {
  product: Product;
  images: ProductImage[];
  selectedImage: ProductImage | undefined;
  onSelectImage: (imageId: string) => void;
}

export function ProductGallery({
  product,
  images,
  selectedImage,
  onSelectImage,
}: ProductGalleryProps) {
  const selectedIndex = Math.max(
    0,
    images.findIndex((image) => image.id === selectedImage?.id),
  );

  function showImageAt(index: number) {
    if (images.length === 0) {
      return;
    }
    const nextIndex = (index + images.length) % images.length;
    onSelectImage(images[nextIndex].id);
  }

  return (
    <div className="flex flex-col gap-4">
      <div
        className={cn(
          "grid gap-3 sm:gap-4",
          images.length > 1 && "sm:grid-cols-[5.5rem_minmax(0,1fr)]",
        )}
      >
        {images.length > 1 && (
          <div className="order-2 flex gap-3 overflow-x-auto pb-1 sm:order-1 sm:flex-col sm:overflow-visible sm:pb-0">
            {images.map((image, index) => {
              const isSelected = image.id === selectedImage?.id;
              return (
                <button
                  key={image.id}
                  type="button"
                  aria-label={`Ver imagen ${index + 1} de ${product.name}`}
                  aria-pressed={isSelected}
                  onClick={() => onSelectImage(image.id)}
                  className={cn(
                    "relative aspect-4/5 w-16 shrink-0 overflow-hidden rounded-xl border-2 bg-muted transition-[border-color,opacity] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:w-full",
                    isSelected
                      ? "border-accent opacity-100"
                      : "border-transparent opacity-75 hover:border-border hover:opacity-100",
                  )}
                >
                  <img
                    src={image.thumbUrl ?? image.url}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                </button>
              );
            })}
          </div>
        )}

        <div className="relative order-1 overflow-hidden rounded-3xl border border-primary/20 bg-primary p-2.5 shadow-[0_24px_60px_-36px_rgba(55,61,32,0.6)] sm:order-2 sm:p-3">
          <div
            className="relative aspect-4/5 w-full overflow-hidden rounded-2xl bg-muted"
            style={productImageTransitionStyle(product.id)}
          >
            {selectedImage ? (
              <img
                src={selectedImage.thumbUrl ?? selectedImage.url}
                alt={selectedImage.altText || product.name}
                decoding="async"
                className="h-full w-full object-cover"
              />
            ) : (
              <div
                aria-hidden="true"
                className="flex h-full w-full items-center justify-center bg-linear-to-br from-primary via-secondary to-muted"
              >
                <span className="font-display text-[9rem] leading-none font-bold text-primary-foreground/35">
                  {product.name.slice(0, 1)}
                </span>
              </div>
            )}

            {images.length > 1 && (
              <div className="absolute inset-x-0 bottom-4 flex items-center justify-between px-4">
                <Button
                  type="button"
                  variant="secondary"
                  size="icon-xl"
                  aria-label="Imagen anterior"
                  onClick={() => showImageAt(selectedIndex - 1)}
                >
                  <ChevronLeftIcon aria-hidden="true" />
                </Button>
                <span className="rounded-full bg-background/90 px-3 py-1 text-xs font-semibold text-foreground shadow-sm">
                  {selectedIndex + 1} / {images.length}
                </span>
                <Button
                  type="button"
                  variant="secondary"
                  size="icon-xl"
                  aria-label="Imagen siguiente"
                  onClick={() => showImageAt(selectedIndex + 1)}
                >
                  <ChevronRightIcon aria-hidden="true" />
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
