import { useId, useState } from "react";
import { z } from "zod";
import { errorText } from "#/lib/admin-session";
import type { Category } from "#/lib/api-types";
import { useCreateCategory, useUpdateCategory } from "#/lib/queries";
import { Button } from "../ui/button";
import { Switch } from "../ui/switch";
import { AdminTextField, zodFieldErrors } from "./admin-fields";

const categoryFormSchema = z.object({
	name: z
		.string()
		.trim()
		.min(1, "Escribe el nombre.")
		.max(80, "Máximo 80 caracteres."),
	slug: z.string().trim().max(80, "Máximo 80 caracteres."),
	description: z.string().trim().max(300, "Máximo 300 caracteres."),
	imageUrl: z
		.string()
		.trim()
		.refine(
			(v) => v === "" || v.startsWith("/") || /^https?:\/\//i.test(v),
			"Usa una URL https://… o una ruta que empiece por /.",
		),
	sortOrder: z
		.string()
		.trim()
		.refine(
			(v) => v === "" || Number.isInteger(Number(v)),
			"Debe ser un número entero.",
		),
	visible: z.boolean(),
});

type CategoryFormValues = z.infer<typeof categoryFormSchema>;

function toFormValues(category?: Category): CategoryFormValues {
	return {
		name: category?.name ?? "",
		slug: category?.slug ?? "",
		description: category?.description ?? "",
		imageUrl: category?.imageUrl ?? "",
		sortOrder: category ? String(category.sortOrder) : "",
		visible: category?.visible ?? true,
	};
}

export interface CategoryEditorProps {
	token: string;
	category?: Category;
	onDone: () => void;
}

export function CategoryEditor({
	token,
	category,
	onDone,
}: CategoryEditorProps) {
	const id = useId();
	const [values, setValues] = useState<CategoryFormValues>(() =>
		toFormValues(category),
	);
	const [errors, setErrors] = useState<Record<string, string>>({});
	const createCategory = useCreateCategory();
	const updateCategory = useUpdateCategory();
	const isSaving = createCategory.isPending || updateCategory.isPending;
	const saveError = createCategory.error ?? updateCategory.error;

	function set<K extends keyof CategoryFormValues>(
		key: K,
		value: CategoryFormValues[K],
	) {
		setValues((current) => ({ ...current, [key]: value }));
	}

	async function handleSubmit(event: React.FormEvent) {
		event.preventDefault();
		const result = categoryFormSchema.safeParse(values);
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
			imageUrl: v.imageUrl || null,
			sortOrder: v.sortOrder === "" ? undefined : Number(v.sortOrder),
			visible: v.visible,
		};
		try {
			if (category) {
				await updateCategory.mutateAsync({ token, id: category.id, input });
			} else {
				await createCategory.mutateAsync({ token, input });
			}
			onDone();
		} catch {
			// El error se muestra desde el estado de la mutación.
		}
	}

	return (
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
				onChange={(e) => set("slug", e.target.value)}
			/>
			<AdminTextField
				id={`${id}-description`}
				label="Descripción"
				multiline
				rows={2}
				value={values.description}
				error={errors.description}
				hint="Se muestra en la tarjeta de la categoría en el inicio."
				onChange={(e) => set("description", e.target.value)}
			/>
			<AdminTextField
				id={`${id}-image`}
				label="Imagen (URL)"
				value={values.imageUrl}
				error={errors.imageUrl}
				placeholder="/media/categories/bebidas.webp o https://…"
				onChange={(e) => set("imageUrl", e.target.value)}
			/>
			{values.imageUrl && !errors.imageUrl && (
				<img
					src={values.imageUrl}
					alt="Vista previa de la imagen de la categoría"
					className="aspect-4/3 w-full max-w-xs rounded-xl bg-muted object-cover"
				/>
			)}
			<AdminTextField
				id={`${id}-order`}
				label="Orden"
				inputMode="numeric"
				value={values.sortOrder}
				error={errors.sortOrder}
				hint="Las de número más bajo salen primero; la primera aparece destacada en el inicio."
				onChange={(e) => set("sortOrder", e.target.value)}
			/>
			<div className="flex items-center justify-between gap-4 rounded-xl border border-border/70 bg-background px-4 py-3">
				<label
					htmlFor={`${id}-visible`}
					className="text-sm font-semibold text-foreground"
				>
					Visible en la tienda
				</label>
				<Switch
					id={`${id}-visible`}
					checked={values.visible}
					onCheckedChange={(checked) => set("visible", checked)}
				/>
			</div>

			{saveError && (
				<p role="alert" className="text-sm text-destructive">
					{errorText(saveError, "No se pudo guardar la categoría.")}
				</p>
			)}

			<div className="flex flex-wrap gap-2">
				<Button type="submit" variant="accent" size="lg" disabled={isSaving}>
					{isSaving
						? "Guardando…"
						: category
							? "Guardar cambios"
							: "Crear categoría"}
				</Button>
				<Button type="button" variant="outline" size="lg" onClick={onDone}>
					Cancelar
				</Button>
			</div>
		</form>
	);
}
