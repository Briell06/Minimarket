import {
	ArrowDownIcon,
	ArrowUpIcon,
	ImagePlusIcon,
	Trash2Icon,
} from "lucide-react";
import { useId, useState } from "react";
import { z } from "zod";
import { errorText } from "#/lib/admin-session";
import type { Category, Product } from "#/lib/api-types";
import { formatCup } from "#/lib/format";
import {
	useCreateProduct,
	useDeleteProductImage,
	useReorderProductImages,
	useSetProductCategory,
	useUpdateProduct,
	useUpdateProductImageAlt,
	useUploadProductImage,
	useUsdToCup,
} from "#/lib/queries";
import { Button } from "../ui/button";
import { Field, FieldLabel } from "../ui/field";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "../ui/select";
import { Switch } from "../ui/switch";
import { AdminTextField, zodFieldErrors } from "./admin-fields";

const NO_CATEGORY = "__none__";

/** Acepta "12,50" o "12.50". */
function parseMoney(value: string) {
	const normalized = value.trim().replace(",", ".");
	return normalized === "" ? Number.NaN : Number(normalized);
}

const productFormSchema = z
	.object({
		name: z
			.string()
			.trim()
			.min(1, "Escribe el nombre.")
			.max(120, "Máximo 120 caracteres."),
		slug: z.string().trim().max(120, "Máximo 120 caracteres."),
		description: z.string().trim().max(2000, "Máximo 2000 caracteres."),
		basePrice: z
			.string()
			.refine(
				(v) => Number.isFinite(parseMoney(v)) && parseMoney(v) >= 0,
				"Indica un precio válido en USD.",
			),
		originalPrice: z
			.string()
			.refine(
				(v) =>
					v.trim() === "" ||
					(Number.isFinite(parseMoney(v)) && parseMoney(v) > 0),
				"Indica un precio válido o déjalo vacío.",
			),
		published: z.boolean(),
		categoryId: z.string(),
	})
	.refine(
		(v) =>
			v.originalPrice.trim() === "" ||
			parseMoney(v.originalPrice) > parseMoney(v.basePrice),
		{
			path: ["originalPrice"],
			message: "Debe ser mayor que el precio actual (si no, no hay oferta).",
		},
	);

type ProductFormValues = z.infer<typeof productFormSchema>;

function toFormValues(product?: Product): ProductFormValues {
	return {
		name: product?.name ?? "",
		slug: product?.slug ?? "",
		description: product?.description ?? "",
		basePrice: product ? String(product.basePrice) : "",
		originalPrice:
			product?.originalPrice !== undefined ? String(product.originalPrice) : "",
		published: product?.published ?? true,
		categoryId: product?.categoryId ?? NO_CATEGORY,
	};
}

export interface ProductEditorProps {
	token: string;
	product?: Product;
	categories: Category[];
	onCreated: (id: string) => void;
	onDone: () => void;
}

export function ProductEditor({
	token,
	product,
	categories,
	onCreated,
	onDone,
}: ProductEditorProps) {
	const id = useId();
	const [values, setValues] = useState<ProductFormValues>(() =>
		toFormValues(product),
	);
	const [errors, setErrors] = useState<Record<string, string>>({});
	const [saved, setSaved] = useState(false);
	const rate = useUsdToCup();

	const createProduct = useCreateProduct();
	const updateProduct = useUpdateProduct();
	const setCategory = useSetProductCategory();
	const isSaving =
		createProduct.isPending || updateProduct.isPending || setCategory.isPending;
	const saveError =
		createProduct.error ?? updateProduct.error ?? setCategory.error;

	function set<K extends keyof ProductFormValues>(
		key: K,
		value: ProductFormValues[K],
	) {
		setValues((current) => ({ ...current, [key]: value }));
		setSaved(false);
	}

	async function handleSubmit(event: React.FormEvent) {
		event.preventDefault();
		const result = productFormSchema.safeParse(values);
		if (!result.success) {
			setErrors(zodFieldErrors(result.error.issues));
			return;
		}
		setErrors({});
		const v = result.data;
		const input = {
			name: v.name,
			slug: v.slug || null,
			description: v.description || null,
			basePrice: parseMoney(v.basePrice),
			originalPrice: v.originalPrice.trim()
				? parseMoney(v.originalPrice)
				: null,
			published: v.published,
		};
		const categoryId = v.categoryId === NO_CATEGORY ? null : v.categoryId;

		try {
			if (product) {
				await updateProduct.mutateAsync({ token, id: product.id, input });
				if (categoryId !== product.categoryId) {
					await setCategory.mutateAsync({ token, id: product.id, categoryId });
				}
				setSaved(true);
			} else {
				const created = await createProduct.mutateAsync({ token, input });
				if (categoryId) {
					await setCategory.mutateAsync({ token, id: created.id, categoryId });
				}
				onCreated(created.id);
			}
		} catch {
			// El error se muestra desde el estado de la mutación.
		}
	}

	const basePreview = parseMoney(values.basePrice);

	return (
		<div className="flex flex-col gap-8">
			<form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
				<AdminTextField
					id={`${id}-name`}
					label="Nombre"
					value={values.name}
					error={errors.name}
					onChange={(e) => set("name", e.target.value)}
				/>
				<AdminTextField
					id={`${id}-slug`}
					label="Identificador (URL)"
					value={values.slug}
					error={errors.slug}
					placeholder="Se genera a partir del nombre"
					hint="Opcional. Solo letras, números y guiones."
					onChange={(e) => set("slug", e.target.value)}
				/>
				<AdminTextField
					id={`${id}-description`}
					label="Descripción"
					multiline
					rows={3}
					value={values.description}
					error={errors.description}
					onChange={(e) => set("description", e.target.value)}
				/>
				<div className="grid gap-4 sm:grid-cols-2">
					<AdminTextField
						id={`${id}-price`}
						label="Precio (USD)"
						inputMode="decimal"
						value={values.basePrice}
						error={errors.basePrice}
						hint={
							rate && Number.isFinite(basePreview)
								? `≈ ${formatCup(basePreview, rate)} hoy`
								: undefined
						}
						onChange={(e) => set("basePrice", e.target.value)}
					/>
					<AdminTextField
						id={`${id}-original`}
						label="Precio antes de la oferta (USD)"
						inputMode="decimal"
						value={values.originalPrice}
						error={errors.originalPrice}
						hint="Opcional. Rellénalo para marcarlo como oferta."
						onChange={(e) => set("originalPrice", e.target.value)}
					/>
				</div>
				<Field className="gap-2">
					<FieldLabel htmlFor={`${id}-category`}>Categoría</FieldLabel>
					<Select
						value={values.categoryId}
						onValueChange={(value) => set("categoryId", value)}
					>
						<SelectTrigger
							id={`${id}-category`}
							className="h-10 w-full bg-background"
						>
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value={NO_CATEGORY}>Sin categoría</SelectItem>
							{categories.map((category) => (
								<SelectItem key={category.id} value={category.id}>
									{category.name}
									{!category.visible && " (oculta)"}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</Field>
				<div className="flex items-center justify-between gap-4 rounded-xl border border-border/70 bg-background px-4 py-3">
					<label
						htmlFor={`${id}-published`}
						className="text-sm font-semibold text-foreground"
					>
						Publicado en la tienda
					</label>
					<Switch
						id={`${id}-published`}
						checked={values.published}
						onCheckedChange={(checked) => set("published", checked)}
					/>
				</div>

				{saveError && (
					<p role="alert" className="text-sm text-destructive">
						{errorText(saveError, "No se pudo guardar el producto.")}
					</p>
				)}
				{saved && !saveError && (
					<output className="text-sm font-semibold text-success">
						Cambios guardados.
					</output>
				)}

				<div className="flex flex-wrap gap-2">
					<Button type="submit" variant="accent" size="lg" disabled={isSaving}>
						{isSaving
							? "Guardando…"
							: product
								? "Guardar cambios"
								: "Crear producto"}
					</Button>
					<Button type="button" variant="outline" size="lg" onClick={onDone}>
						{product ? "Cerrar" : "Cancelar"}
					</Button>
				</div>
			</form>

			{product ? (
				<ProductImages token={token} product={product} />
			) : (
				<p className="rounded-xl bg-muted/60 p-3 text-sm text-muted-foreground">
					Podrás subir fotos en cuanto crees el producto.
				</p>
			)}
		</div>
	);
}

function ProductImages({
	token,
	product,
}: {
	token: string;
	product: Product;
}) {
	const inputId = useId();
	const upload = useUploadProductImage();
	const reorder = useReorderProductImages();
	const updateAlt = useUpdateProductImageAlt();
	const removeImage = useDeleteProductImage();
	const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
	const [uploadError, setUploadError] = useState<string | null>(null);
	const images = [...product.images].sort((a, b) => a.sortOrder - b.sortOrder);
	const mutationError = reorder.error ?? updateAlt.error ?? removeImage.error;

	async function handleFiles(files: FileList | null) {
		if (!files?.length) return;
		setUploadError(null);
		for (const file of Array.from(files)) {
			const form = new FormData();
			form.set("token", token);
			form.set("productId", product.id);
			form.set("file", file);
			try {
				await upload.mutateAsync(form);
			} catch (error) {
				setUploadError(
					`${file.name}: ${errorText(error, "no se pudo subir.")}`,
				);
				break;
			}
		}
	}

	function move(index: number, direction: -1 | 1) {
		const ids = images.map((image) => image.id);
		const target = index + direction;
		if (target < 0 || target >= ids.length) return;
		[ids[index], ids[target]] = [ids[target], ids[index]];
		reorder.mutate({ token, productId: product.id, ids });
	}

	return (
		<section
			aria-labelledby={`${inputId}-title`}
			className="flex flex-col gap-4"
		>
			<div className="flex items-center justify-between gap-4">
				<h3
					id={`${inputId}-title`}
					className="font-display text-xl font-bold text-foreground"
				>
					Fotos
				</h3>
				<Button asChild variant="outline" size="sm" disabled={upload.isPending}>
					<label htmlFor={inputId} className="cursor-pointer">
						<ImagePlusIcon data-icon="inline-start" aria-hidden="true" />
						{upload.isPending ? "Subiendo…" : "Subir fotos"}
					</label>
				</Button>
				<input
					id={inputId}
					type="file"
					accept="image/jpeg,image/png,image/webp"
					multiple
					className="sr-only"
					onChange={(event) => {
						void handleFiles(event.target.files);
						event.target.value = "";
					}}
				/>
			</div>
			<p className="text-xs text-muted-foreground">
				JPG, PNG o WebP de hasta 5 MB. La primera foto es la portada.
			</p>

			{(uploadError || mutationError) && (
				<p role="alert" className="text-sm text-destructive">
					{uploadError ?? errorText(mutationError)}
				</p>
			)}

			{images.length === 0 ? (
				<p className="rounded-xl border border-dashed border-input p-6 text-center text-sm text-muted-foreground">
					Este producto aún no tiene fotos.
				</p>
			) : (
				<ul className="flex flex-col gap-3">
					{images.map((image, index) => (
						<li
							key={image.id}
							className="flex gap-3 rounded-xl border border-border/70 bg-background p-3"
						>
							<img
								src={image.thumbUrl ?? image.url}
								alt={image.altText || `Foto ${index + 1}`}
								className="size-20 shrink-0 rounded-lg bg-muted object-cover"
							/>
							<div className="flex min-w-0 flex-1 flex-col gap-2">
								<label className="sr-only" htmlFor={`${image.id}-alt`}>
									Texto alternativo de la foto {index + 1}
								</label>
								<input
									id={`${image.id}-alt`}
									defaultValue={image.altText}
									placeholder="Describe la foto (accesibilidad)"
									maxLength={200}
									className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
									onBlur={(event) => {
										const altText = event.target.value.trim();
										if (altText !== image.altText) {
											updateAlt.mutate({
												token,
												productId: product.id,
												imageId: image.id,
												altText,
											});
										}
									}}
								/>
								<div className="flex flex-wrap items-center gap-1">
									{index === 0 && (
										<span className="mr-1 rounded-full bg-primary px-2 py-0.5 text-[11px] font-bold text-primary-foreground">
											Portada
										</span>
									)}
									<Button
										type="button"
										variant="ghost"
										size="icon-sm"
										aria-label={`Subir foto ${index + 1}`}
										disabled={index === 0 || reorder.isPending}
										onClick={() => move(index, -1)}
									>
										<ArrowUpIcon aria-hidden="true" />
									</Button>
									<Button
										type="button"
										variant="ghost"
										size="icon-sm"
										aria-label={`Bajar foto ${index + 1}`}
										disabled={index === images.length - 1 || reorder.isPending}
										onClick={() => move(index, 1)}
									>
										<ArrowDownIcon aria-hidden="true" />
									</Button>
									{confirmDeleteId === image.id ? (
										<span className="ml-auto flex items-center gap-1">
											<Button
												type="button"
												variant="destructive"
												size="sm"
												disabled={removeImage.isPending}
												onClick={() =>
													removeImage.mutate(
														{ token, productId: product.id, imageId: image.id },
														{ onSettled: () => setConfirmDeleteId(null) },
													)
												}
											>
												Borrar
											</Button>
											<Button
												type="button"
												variant="ghost"
												size="sm"
												onClick={() => setConfirmDeleteId(null)}
											>
												No
											</Button>
										</span>
									) : (
										<Button
											type="button"
											variant="ghost"
											size="icon-sm"
											className="ml-auto text-muted-foreground hover:text-destructive"
											aria-label={`Borrar foto ${index + 1}`}
											onClick={() => setConfirmDeleteId(image.id)}
										>
											<Trash2Icon aria-hidden="true" />
										</Button>
									)}
								</div>
							</div>
						</li>
					))}
				</ul>
			)}
		</section>
	);
}
