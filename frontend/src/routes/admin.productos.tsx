import { createFileRoute } from "@tanstack/react-router";
import { PlusIcon, SearchIcon, Trash2Icon } from "lucide-react";
import { useMemo, useState } from "react";
import { ProductEditor } from "#/components/admin/product-editor";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from "#/components/ui/sheet";
import { errorText, useAdminToken } from "#/lib/admin-session";
import { formatCup, formatPrice } from "#/lib/format";
import {
	useAdminCategories,
	useAdminProducts,
	useDeleteProduct,
	useUsdToCup,
} from "#/lib/queries";

export const Route = createFileRoute("/admin/productos")({
	component: AdminProductsPage,
});

/** `null` = cerrado, `"new"` = creando, otro valor = id del producto en edición. */
type EditorState = null | "new" | string;

function normalize(value: string) {
	return value
		.normalize("NFD")
		.replace(/\p{Diacritic}/gu, "")
		.toLowerCase();
}

function AdminProductsPage() {
	const token = useAdminToken();
	const productsQuery = useAdminProducts(token);
	const categoriesQuery = useAdminCategories(token);
	const deleteProduct = useDeleteProduct();
	const rate = useUsdToCup();
	const [search, setSearch] = useState("");
	const [editor, setEditor] = useState<EditorState>(null);
	const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

	const products = productsQuery.data ?? [];
	const categories = categoriesQuery.data ?? [];
	const categoryNames = useMemo(
		() => new Map(categories.map((category) => [category.id, category.name])),
		[categories],
	);
	const filtered = useMemo(() => {
		const term = normalize(search.trim());
		if (!term) return products;
		return products.filter((product) =>
			normalize(`${product.name} ${product.slug}`).includes(term),
		);
	}, [products, search]);

	const editingProduct =
		editor && editor !== "new"
			? products.find((product) => product.id === editor)
			: undefined;

	return (
		<section aria-labelledby="admin-products-title">
			<div className="mb-6 flex flex-wrap items-end justify-between gap-4">
				<div>
					<h1
						id="admin-products-title"
						className="font-display text-3xl font-bold text-foreground"
					>
						Productos
					</h1>
					<p className="mt-1 text-sm text-muted-foreground">
						{productsQuery.isSuccess
							? `${products.length} productos · ${products.filter((p) => p.published).length} publicados`
							: "Gestiona el catálogo de la tienda."}
					</p>
				</div>
				<Button
					type="button"
					variant="accent"
					size="lg"
					onClick={() => setEditor("new")}
				>
					<PlusIcon data-icon="inline-start" aria-hidden="true" />
					Nuevo producto
				</Button>
			</div>

			<div className="relative mb-4 max-w-md">
				<SearchIcon
					aria-hidden="true"
					className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
				/>
				<label htmlFor="admin-products-search" className="sr-only">
					Buscar productos
				</label>
				<Input
					id="admin-products-search"
					type="search"
					value={search}
					placeholder="Buscar por nombre o identificador"
					className="h-10 bg-background pl-9"
					onChange={(event) => setSearch(event.target.value)}
				/>
			</div>

			{productsQuery.isPending ? (
				<output className="block py-12 text-center text-muted-foreground">
					Cargando productos…
				</output>
			) : productsQuery.isError ? (
				<p
					role="alert"
					className="rounded-xl border border-destructive/30 p-4 text-sm text-destructive"
				>
					{errorText(
						productsQuery.error,
						"No se pudieron cargar los productos.",
					)}
				</p>
			) : filtered.length === 0 ? (
				<p className="rounded-xl border border-dashed border-input p-10 text-center text-muted-foreground">
					{products.length === 0
						? "Aún no hay productos."
						: "Ningún producto coincide con la búsqueda."}
				</p>
			) : (
				<ul className="flex flex-col gap-2">
					{filtered.map((product) => {
						const cover = [...product.images].sort(
							(a, b) => a.sortOrder - b.sortOrder,
						)[0];
						const hasOffer =
							product.originalPrice !== undefined &&
							product.originalPrice > product.basePrice;
						return (
							<li
								key={product.id}
								className="flex flex-wrap items-center gap-3 rounded-2xl border border-border/70 bg-card p-3 shadow-card sm:flex-nowrap sm:gap-4"
							>
								{cover ? (
									<img
										src={cover.thumbUrl ?? cover.url}
										alt=""
										loading="lazy"
										className="size-14 shrink-0 rounded-lg bg-muted object-cover"
									/>
								) : (
									<span
										aria-hidden="true"
										className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-muted font-display text-xl font-bold text-primary/40"
									>
										{product.name.slice(0, 1)}
									</span>
								)}
								<div className="min-w-0 flex-1">
									<p className="truncate font-semibold text-foreground">
										{product.name}
									</p>
									<p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
										<span>
											{product.categoryId
												? (categoryNames.get(product.categoryId) ?? "—")
												: "Sin categoría"}
										</span>
										<span aria-hidden="true">·</span>
										<span
											className={
												product.published
													? "rounded-full bg-success/15 px-2 py-0.5 font-semibold text-success"
													: "rounded-full bg-muted px-2 py-0.5 font-semibold"
											}
										>
											{product.published ? "Publicado" : "Borrador"}
										</span>
										{hasOffer && (
											<span className="rounded-full border border-accent/40 bg-discount px-2 py-0.5 font-semibold text-foreground">
												Oferta
											</span>
										)}
									</p>
								</div>
								<div className="text-right tabular-nums">
									<p className="font-semibold text-foreground">
										{formatPrice(product.basePrice)} USD
									</p>
									{rate && (
										<p className="text-xs text-muted-foreground">
											{formatCup(product.basePrice, rate)}
										</p>
									)}
								</div>
								<div className="flex items-center gap-1">
									{confirmDeleteId === product.id ? (
										<>
											<Button
												type="button"
												variant="destructive"
												size="sm"
												disabled={deleteProduct.isPending}
												onClick={() =>
													deleteProduct.mutate(
														{ token, id: product.id },
														{ onSettled: () => setConfirmDeleteId(null) },
													)
												}
											>
												¿Borrar?
											</Button>
											<Button
												type="button"
												variant="ghost"
												size="sm"
												onClick={() => setConfirmDeleteId(null)}
											>
												No
											</Button>
										</>
									) : (
										<>
											<Button
												type="button"
												variant="outline"
												size="sm"
												onClick={() => setEditor(product.id)}
											>
												Editar
											</Button>
											<Button
												type="button"
												variant="ghost"
												size="icon-sm"
												className="text-muted-foreground hover:text-destructive"
												aria-label={`Borrar ${product.name}`}
												onClick={() => setConfirmDeleteId(product.id)}
											>
												<Trash2Icon aria-hidden="true" />
											</Button>
										</>
									)}
								</div>
							</li>
						);
					})}
				</ul>
			)}
			{deleteProduct.isError && (
				<p role="alert" className="mt-4 text-sm text-destructive">
					{errorText(deleteProduct.error, "No se pudo borrar el producto.")}
				</p>
			)}

			<Sheet
				open={editor !== null}
				onOpenChange={(open) => !open && setEditor(null)}
			>
				<SheetContent
					side="right"
					className="w-full gap-0 overflow-y-auto p-0 sm:max-w-xl"
				>
					<SheetHeader className="border-b px-6 py-5 text-left">
						<SheetTitle>
							{editor === "new" ? "Nuevo producto" : "Editar producto"}
						</SheetTitle>
						<SheetDescription>
							Los precios se guardan en USD; la tienda los muestra también en
							CUP.
						</SheetDescription>
					</SheetHeader>
					<div className="p-6">
						{editor === "new" ? (
							<ProductEditor
								key="new"
								token={token}
								categories={categories}
								onCreated={(id) => setEditor(id)}
								onDone={() => setEditor(null)}
							/>
						) : editingProduct ? (
							<ProductEditor
								key={editingProduct.id}
								token={token}
								product={editingProduct}
								categories={categories}
								onCreated={(id) => setEditor(id)}
								onDone={() => setEditor(null)}
							/>
						) : (
							<output className="block py-8 text-center text-muted-foreground">
								Cargando…
							</output>
						)}
					</div>
				</SheetContent>
			</Sheet>
		</section>
	);
}
