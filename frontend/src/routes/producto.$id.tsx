import type { ErrorComponentProps } from "@tanstack/react-router";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import {
	CheckIcon,
	ChevronLeftIcon,
	ChevronRightIcon,
	MessageCircleIcon,
	MinusIcon,
	PlusIcon,
	ShieldCheckIcon,
	ShoppingBagIcon,
} from "lucide-react";
import { useState } from "react";
import { Badge } from "#/components/ui/badge";
import { Button } from "#/components/ui/button";
import { Card, CardContent } from "#/components/ui/card";
import { Separator } from "#/components/ui/separator";
import type {
	PremiumDetails as PremiumDetailsData,
	Product,
	ProductImage,
	ProductVariant,
} from "#/lib/api-types";
import { useCartStore } from "#/lib/cart-store";
import { formatPrice } from "#/lib/format";
import { emptyProductSearch } from "#/lib/product-search";
import {
	API_CACHE_TIME_MS,
	productQueryOptions,
	useSuspenseProduct,
} from "#/lib/queries";
import { cn } from "#/lib/utils";
import {
	productImageTransitionStyle,
	productThumbnailTransitionStyle,
} from "#/lib/view-transitions";

function isNotFoundError(error: unknown) {
	return (
		typeof error === "object" &&
		error !== null &&
		"status" in error &&
		error.status === 404
	);
}

export const Route = createFileRoute("/producto/$id")({
	loader: async ({ context: { queryClient }, params: { id } }) => {
		try {
			await queryClient.query({
				...productQueryOptions(id),
				staleTime: API_CACHE_TIME_MS,
			});
		} catch (error) {
			if (isNotFoundError(error)) {
				throw notFound();
			}
			throw error;
		}
	},
	staleTime: API_CACHE_TIME_MS,
	pendingComponent: ProductPending,
	errorComponent: ProductError,
	notFoundComponent: ProductNotFound,
	component: ProductPage,
});

function ProductPending() {
	return (
		<section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
			<output className="block text-base text-muted-foreground">
				Cargando producto…
			</output>
		</section>
	);
}

function ProductError({ reset }: ErrorComponentProps) {
	return (
		<section className="mx-auto flex min-h-[50vh] w-full max-w-3xl flex-col justify-center px-4 py-16 sm:px-6 lg:px-8">
			<h1 className="font-display text-4xl font-bold tracking-tight text-foreground">
				No pudimos cargar el producto
			</h1>
			<p className="mt-4 max-w-xl text-lg leading-8 text-muted-foreground">
				Revisa tu conexión e inténtalo de nuevo.
			</p>
			<Button type="button" className="mt-6 w-fit" onClick={reset}>
				Reintentar
			</Button>
		</section>
	);
}

function ProductNotFound() {
	const { id } = Route.useParams();

	return (
		<section className="mx-auto flex min-h-[55vh] w-full max-w-3xl flex-col justify-center px-4 py-16 sm:px-6 lg:px-8">
			<Badge variant="outline" className="w-fit">
				Producto no encontrado
			</Badge>
			<h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-foreground">
				No encontramos este producto
			</h1>
			<p className="mt-4 max-w-xl text-base leading-7 text-muted-foreground">
				Puede que ya no esté disponible o que el enlace haya cambiado. Te
				esperamos en el resto del catálogo.
			</p>
			<p className="mt-2 font-mono text-xs text-muted-foreground">
				Referencia: {id}
			</p>
			<Button asChild variant="accent" size="xl" className="mt-6 w-fit">
				<Link to="/productos" search={emptyProductSearch}>
					Volver al catálogo
				</Link>
			</Button>
		</section>
	);
}

function ProductPage() {
	const { id } = Route.useParams();
	const productQuery = useSuspenseProduct(id);

	return (
		<ProductDetail key={productQuery.data.id} product={productQuery.data} />
	);
}

interface ProductGalleryProps {
	product: Product;
	images: ProductImage[];
	selectedImage: ProductImage | undefined;
	onSelectImage: (imageId: string) => void;
}

function ProductGallery({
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
										"relative aspect-[4/5] w-16 shrink-0 overflow-hidden rounded-lg border bg-muted transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:w-full",
										isSelected
											? "border-primary ring-2 ring-primary/20"
											: "border-border/70 hover:border-primary/50",
									)}
								>
									<img
										src={image.thumbUrl ?? image.url}
										alt=""
										loading="lazy"
										decoding="async"
										style={productThumbnailTransitionStyle(
											product.id,
											image.id,
										)}
										className="h-full w-full object-cover"
									/>
								</button>
							);
						})}
					</div>
				)}

				<div
					className={cn(
						"relative order-1 overflow-hidden rounded-3xl border border-border/70 bg-card sm:order-2",
					)}
				>
					<div className="aspect-[4/5] w-full bg-muted">
						{selectedImage ? (
							<img
								src={selectedImage.url}
								alt={selectedImage.altText || product.name}
								decoding="async"
								style={productImageTransitionStyle(product.id)}
								className="h-full w-full object-cover"
							/>
						) : (
							<div
								aria-hidden="true"
								style={productImageTransitionStyle(product.id)}
								className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary via-secondary to-muted"
							>
								<span className="font-display text-[9rem] leading-none font-bold text-primary-foreground/35">
									{product.name.slice(0, 1)}
								</span>
							</div>
						)}
					</div>

					{product.isPremium && (
						<Badge className="absolute top-4 left-4 bg-premium text-primary-foreground hover:bg-premium">
							Serie premium
						</Badge>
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
	);
}

interface VariantSelectorProps {
	colors: string[];
	sizes: string[];
	selectedColor: string;
	selectedSize: string;
	onSelectColor: (color: string) => void;
	onSelectSize: (size: string) => void;
}

function VariantSelector({
	colors,
	sizes,
	selectedColor,
	selectedSize,
	onSelectColor,
	onSelectSize,
}: VariantSelectorProps) {
	const optionClassName = (selected: boolean) =>
		cn(
			"inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border px-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
			selected
				? "border-primary bg-primary text-primary-foreground"
				: "border-border bg-background text-foreground hover:bg-muted",
		);

	return (
		<div className="flex flex-col gap-5">
			<fieldset className="flex flex-col gap-3">
				<legend className="flex w-full items-center justify-between gap-4 text-sm font-semibold text-foreground">
					<span>Color</span>
					<span className="font-normal text-muted-foreground">
						{selectedColor || "Sin selección"}
					</span>
				</legend>
				<div className="flex flex-wrap gap-2">
					{colors.map((color) => (
						<button
							key={color}
							type="button"
							aria-pressed={selectedColor === color}
							className={optionClassName(selectedColor === color)}
							onClick={() => onSelectColor(color)}
						>
							{color}
						</button>
					))}
				</div>
			</fieldset>

			<fieldset className="flex flex-col gap-3">
				<legend className="flex w-full items-center justify-between gap-4 text-sm font-semibold text-foreground">
					<span>Talla</span>
					<span className="font-normal text-muted-foreground">
						{selectedSize || "Sin selección"}
					</span>
				</legend>
				<div className="flex flex-wrap gap-2">
					{sizes.map((size) => (
						<button
							key={size}
							type="button"
							aria-pressed={selectedSize === size}
							className={optionClassName(selectedSize === size)}
							onClick={() => onSelectSize(size)}
						>
							{size}
						</button>
					))}
				</div>
			</fieldset>
		</div>
	);
}

function PremiumDetails({ premium }: { premium: PremiumDetailsData }) {
	return (
		<Card className="mt-12 gap-0 overflow-hidden border-premium/20">
			<CardContent className="grid gap-8 p-6 sm:p-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
				<div className="flex flex-col gap-6">
					<div>
						<Badge className="bg-premium text-primary-foreground hover:bg-premium">
							Serie premium
						</Badge>
						<h2 className="mt-4 text-balance font-display text-3xl leading-tight font-bold tracking-[-0.025em] text-foreground sm:text-4xl">
							{premium.tagline || "Una pieza especial"}
						</h2>
						{premium.story && (
							<p className="mt-4 text-pretty text-base leading-7 text-muted-foreground">
								{premium.story}
							</p>
						)}
					</div>

					{premium.composition.length > 0 && (
						<div>
							<h3 className="text-sm font-bold text-foreground">Composición</h3>
							<ul className="mt-3 flex flex-col gap-3">
								{premium.composition.map((item) => (
									<li key={item.fiber} className="flex flex-col gap-1.5">
										<div className="flex items-center justify-between gap-4 text-sm">
											<span className="font-semibold text-foreground">
												{item.fiber}
											</span>
											<span className="text-muted-foreground">
												{item.percent}%
											</span>
										</div>
										<div className="h-1.5 overflow-hidden rounded-full bg-muted">
											<div
												className="h-full rounded-full bg-primary"
												style={{ width: `${item.percent}%` }}
											/>
										</div>
									</li>
								))}
							</ul>
						</div>
					)}
				</div>

				<div className="grid content-start gap-7 sm:grid-cols-2">
					<dl className="flex flex-col gap-4 text-sm">
						{premium.origin && (
							<div>
								<dt className="text-muted-foreground">Origen</dt>
								<dd className="mt-0.5 font-semibold text-foreground">
									{premium.origin}
								</dd>
							</div>
						)}
						{premium.fabricWeightGsm !== null && (
							<div>
								<dt className="text-muted-foreground">Gramaje</dt>
								<dd className="mt-0.5 font-semibold text-foreground">
									{premium.fabricWeightGsm} g/m²
								</dd>
							</div>
						)}
						{premium.limitedUnits !== null && (
							<div>
								<dt className="text-muted-foreground">Edición limitada</dt>
								<dd className="mt-0.5 font-semibold text-foreground">
									{premium.limitedUnits} unidades
								</dd>
							</div>
						)}
					</dl>

					{premium.care.length > 0 && (
						<div>
							<h3 className="text-sm font-bold text-foreground">Cuidados</h3>
							<ul className="mt-3 flex flex-col gap-2 text-sm text-muted-foreground">
								{premium.care.map((care) => (
									<li key={care} className="flex items-start gap-2">
										<CheckIcon
											className="mt-0.5 size-4 shrink-0 text-success"
											aria-hidden="true"
										/>
										<span>{care}</span>
									</li>
								))}
							</ul>
						</div>
					)}

					{premium.tests.length > 0 && (
						<div className="sm:col-span-2">
							<h3 className="text-sm font-bold text-foreground">Ensayos</h3>
							<ul className="mt-3 divide-y divide-border/60 overflow-hidden rounded-lg border border-border/60">
								{premium.tests.map((test) => (
									<li
										key={`${test.name}-${test.method}`}
										className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-sm"
									>
										<span className="font-semibold text-foreground">
											{test.name}
										</span>
										<span className="text-muted-foreground">
											{test.method} / {test.result}
										</span>
									</li>
								))}
							</ul>
						</div>
					)}
				</div>
			</CardContent>
		</Card>
	);
}

function ProductDetail({ product }: { product: Product }) {
	const images = product.images;
	const activeVariants = product.variants.filter((variant) => variant.isActive);
	const initialVariant =
		activeVariants.find((variant) => variant.stockQuantity > 0) ??
		activeVariants[0];

	const [selectedColor, setSelectedColor] = useState(
		initialVariant?.color ?? "",
	);
	const [selectedSize, setSelectedSize] = useState(initialVariant?.size ?? "");
	const [selectedImageId, setSelectedImageId] = useState(images[0]?.id ?? "");
	const [quantity, setQuantity] = useState(1);
	const [added, setAdded] = useState(false);
	const addItem = useCartStore((state) => state.addItem);

	const selectedImage =
		images.find((image) => image.id === selectedImageId) ?? images[0];
	const selectedVariant =
		activeVariants.find(
			(variant) =>
				variant.color === selectedColor && variant.size === selectedSize,
		) ?? undefined;
	const colors = Array.from(
		new Set(activeVariants.map((variant) => variant.color)),
	);
	const sizesForColor = Array.from(
		new Set(
			activeVariants
				.filter((variant) => variant.color === selectedColor)
				.map((variant) => variant.size),
		),
	);

	const displayPrice = selectedVariant?.price ?? product.basePrice;
	const originalPrice = product.originalPrice;
	const hasDiscount =
		originalPrice !== undefined && originalPrice > displayPrice;
	const discountPercent = hasDiscount
		? Math.round(((originalPrice - displayPrice) / originalPrice) * 100)
		: 0;
	const stock = selectedVariant?.stockQuantity ?? 0;
	const canBuy = Boolean(selectedVariant && stock > 0);
	const maxQuantity = canBuy ? Math.min(20, stock) : 1;

	function applyVariant(variant: ProductVariant) {
		setSelectedColor(variant.color);
		setSelectedSize(variant.size);
		setQuantity(1);
		setAdded(false);
		const variantImage = images.find((image) => image.variantId === variant.id);
		if (variantImage) {
			setSelectedImageId(variantImage.id);
		}
	}

	function selectColor(color: string) {
		const variant =
			activeVariants.find(
				(item) => item.color === color && item.size === selectedSize,
			) ?? activeVariants.find((item) => item.color === color);
		if (variant) {
			applyVariant(variant);
		}
	}

	function selectSize(size: string) {
		const variant = activeVariants.find(
			(item) => item.color === selectedColor && item.size === size,
		);
		if (variant) {
			applyVariant(variant);
		}
	}

	return (
		<article className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
			<nav aria-label="Migas de pan" className="mb-6">
				<ol className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
					<li>
						<Link
							to="/"
							className="rounded-sm underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
						>
							Inicio
						</Link>
					</li>
					<li aria-hidden="true">/</li>
					<li>
						<Link
							to="/productos"
							search={emptyProductSearch}
							className="rounded-sm underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
						>
							Productos
						</Link>
					</li>
					<li aria-hidden="true">/</li>
					<li
						aria-current="page"
						className="line-clamp-1 font-semibold text-foreground"
					>
						{product.name}
					</li>
				</ol>
			</nav>

			<div className="grid gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] xl:gap-16">
				<ProductGallery
					product={product}
					images={images}
					selectedImage={selectedImage}
					onSelectImage={setSelectedImageId}
				/>

				<div className="flex flex-col gap-6 lg:sticky lg:top-28 lg:self-start">
					<div className="flex flex-wrap items-center gap-2">
						{product.isPremium && (
							<Badge className="bg-premium text-primary-foreground hover:bg-premium">
								Serie premium
							</Badge>
						)}
						{hasDiscount && (
							<Badge className="bg-discount text-foreground hover:bg-discount">
								Oferta
							</Badge>
						)}
					</div>

					<div className="flex flex-col gap-4">
						<h1 className="text-balance font-display text-4xl leading-[1.02] font-bold tracking-[-0.03em] text-foreground sm:text-5xl">
							{product.name}
						</h1>
						<p className="text-pretty text-base leading-7 text-muted-foreground">
							{product.description || "Un producto seleccionado para ti."}
						</p>
					</div>

					<div className="flex flex-wrap items-end gap-3">
						<span className="font-display text-3xl leading-none font-bold text-foreground">
							{formatPrice(displayPrice)}
						</span>
						{hasDiscount && originalPrice !== undefined && (
							<>
								<span className="pb-0.5 text-lg text-muted-foreground line-through">
									{formatPrice(originalPrice)}
								</span>
								<Badge className="mb-1 bg-discount text-foreground hover:bg-discount">
									-{discountPercent}%
								</Badge>
							</>
						)}
					</div>

					<Separator />

					{activeVariants.length > 0 ? (
						<VariantSelector
							colors={colors}
							sizes={sizesForColor}
							selectedColor={selectedColor}
							selectedSize={selectedSize}
							onSelectColor={selectColor}
							onSelectSize={selectSize}
						/>
					) : (
						<p className="text-sm text-muted-foreground">
							Este producto no tiene variantes disponibles por ahora.
						</p>
					)}

					<div className="flex items-center gap-2 text-sm">
						<span
							aria-hidden="true"
							className={cn(
								"size-2 rounded-full",
								canBuy ? "bg-success" : "bg-destructive",
							)}
						/>
						<span
							className={cn(
								"font-semibold",
								canBuy ? "text-success" : "text-destructive",
							)}
						>
							{canBuy
								? stock <= 5
									? `Últimas ${stock} unidades`
									: "En stock"
								: "Agotado"}
						</span>
					</div>

					<div className="grid gap-3 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-end">
						<fieldset className="flex flex-col gap-2">
							<legend className="text-sm font-semibold text-foreground">
								Cantidad
							</legend>
							<div className="flex items-center rounded-lg border border-border bg-background">
								<Button
									type="button"
									variant="ghost"
									size="icon-xl"
									aria-label="Disminuir cantidad"
									disabled={quantity <= 1 || !canBuy}
									onClick={() => {
										setQuantity((current) => Math.max(1, current - 1));
										setAdded(false);
									}}
								>
									<MinusIcon aria-hidden="true" />
								</Button>
								<output
									aria-label="Cantidad seleccionada"
									className="min-w-10 text-center text-sm font-semibold text-foreground"
								>
									{quantity}
								</output>
								<Button
									type="button"
									variant="ghost"
									size="icon-xl"
									aria-label="Aumentar cantidad"
									disabled={!canBuy || quantity >= maxQuantity}
									onClick={() => {
										setQuantity((current) =>
											Math.min(maxQuantity, current + 1),
										);
										setAdded(false);
									}}
								>
									<PlusIcon aria-hidden="true" />
								</Button>
							</div>
						</fieldset>

						<Button
							type="button"
							variant="accent"
							size="xl"
							className="font-semibold"
							disabled={!canBuy}
							onClick={() => {
								if (!selectedVariant || !canBuy) {
									return;
								}
								addItem(
									{
										productId: product.id,
										variantId: selectedVariant.id,
										slug: product.slug,
										name: product.name,
										size: selectedVariant.size,
										color: selectedVariant.color,
										unitPriceCents: Math.round(displayPrice * 100),
										imageUrl:
											selectedImage?.thumbUrl ?? selectedImage?.url ?? null,
										stockQuantity: selectedVariant.stockQuantity,
									},
									quantity,
								);
								setAdded(true);
							}}
						>
							{added ? (
								<>
									<CheckIcon data-icon="inline-start" aria-hidden="true" />
									Añadido al carrito
								</>
							) : (
								<>
									<ShoppingBagIcon
										data-icon="inline-start"
										aria-hidden="true"
									/>
									Añadir al carrito
								</>
							)}
						</Button>
					</div>

					{added && (
						<p
							aria-live="polite"
							className="text-sm font-semibold text-success"
						>
							Producto añadido al carrito.
						</p>
					)}

					<Card className="gap-0 rounded-2xl border-border/70 bg-card/70 p-4">
						<CardContent className="grid gap-4 p-0 sm:grid-cols-2">
							<div className="flex items-start gap-3">
								<span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-success/15 text-success">
									<MessageCircleIcon className="size-4" aria-hidden="true" />
								</span>
								<p className="text-sm leading-6 text-muted-foreground">
									<span className="font-semibold text-foreground">
										Compra por WhatsApp
									</span>
									<br />
									Confirmamos disponibilidad y entrega al instante.
								</p>
							</div>
							<div className="flex items-start gap-3">
								<span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-warning/25 text-foreground">
									<ShieldCheckIcon className="size-4" aria-hidden="true" />
								</span>
								<p className="text-sm leading-6 text-muted-foreground">
									<span className="font-semibold text-foreground">
										Selección cuidada
									</span>
									<br />
									Productos revisados antes de llegar a tus manos.
								</p>
							</div>
						</CardContent>
					</Card>
				</div>
			</div>

			{product.premium && <PremiumDetails premium={product.premium} />}
		</article>
	);
}
