import { Link } from "@tanstack/react-router";
import { ArrowRightIcon, BadgePercentIcon } from "lucide-react";
import { useSuspenseFeaturedCategories } from "#/lib/queries";
import type { CategoryTileProps } from "./category-tile";
import { CategoryTile } from "./category-tile";
import { Button } from "./ui/button";

const MAX_FEATURED_CATEGORIES = 3;
const DEFAULT_CATEGORY_DESCRIPTION = "Productos seleccionados para tu mesa.";

const categoryArtwork: Record<
  string,
  Pick<CategoryTileProps, "imageSrc" | "imageWidth" | "imageHeight">
> = {
  "frutas-y-verduras": {
    imageSrc: "/media/home/frescos.webp",
    imageWidth: 714,
    imageHeight: 952,
  },
  panaderia: {
    imageSrc: "/media/home/panaderia.webp",
    imageWidth: 800,
    imageHeight: 1072,
  },
  despensa: {
    imageSrc: "/media/home/despensa.webp",
    imageWidth: 800,
    imageHeight: 1008,
  },
};

export function HomeCategories() {
  const featuredCategoriesQuery = useSuspenseFeaturedCategories();
  const categories = featuredCategoriesQuery.data.slice(0, MAX_FEATURED_CATEGORIES);

  return (
    <section
      aria-labelledby="categorias-title"
      className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24"
    >
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <h2
            id="categorias-title"
            className="font-display text-3xl leading-tight font-bold tracking-tight text-foreground sm:text-4xl"
          >
            Encuentra lo que buscas
          </h2>
          <p className="mt-3 text-pretty text-base leading-7 text-muted-foreground sm:text-lg">
            Explora por categoría y agrega tus favoritos al carrito.
          </p>
        </div>
        <Button
          asChild
          variant="link"
          size="xl"
          className="self-start px-0 font-semibold md:self-auto"
        >
          <Link to="/productos">
            Ver todo el catálogo
            <ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
          </Link>
        </Button>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-12 lg:grid-rows-[16rem_16rem] lg:gap-5">
        {categories.map((category, index) => (
          <CategoryTile
            key={category.id}
            slug={category.slug}
            title={category.name}
            description={category.description || DEFAULT_CATEGORY_DESCRIPTION}
            featured={index === 0}
            {...(categoryArtwork[category.slug] ?? {})}
          />
        ))}

        <div className="relative flex flex-col justify-between gap-6 overflow-hidden rounded-2xl bg-discount p-6 text-foreground sm:col-span-2 lg:col-span-6 lg:p-8">
          <BadgePercentIcon
            aria-hidden="true"
            className="pointer-events-none absolute -right-6 -bottom-8 size-48 -rotate-12 text-primary/10"
          />
          <div className="relative max-w-md">
            <h3 className="font-display text-2xl font-bold tracking-[-0.02em] sm:text-3xl">
              Ofertas de la semana
            </h3>
            <p className="mt-2 text-sm leading-6 text-foreground/80 sm:text-base">
              Precios especiales en productos seleccionados. Aprovecha antes de que se terminen.
            </p>
          </div>
          <Button asChild variant="default" size="xl" className="relative w-fit px-5 font-semibold">
            <Link to="/productos" search={{ ofertas: true }}>
              Ver ofertas
              <ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
