import { createFileRoute } from "@tanstack/react-router";
import { PlusIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";
import { CategoryEditor } from "#/components/admin/category-editor";
import { Button } from "#/components/ui/button";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from "#/components/ui/sheet";
import { errorText, useAdminToken } from "#/lib/admin-session";
import { useAdminCategories, useDeleteCategory } from "#/lib/queries";

export const Route = createFileRoute("/admin/categorias")({
	component: AdminCategoriesPage,
});

type EditorState = null | "new" | string;

function AdminCategoriesPage() {
	const token = useAdminToken();
	const categoriesQuery = useAdminCategories(token);
	const deleteCategory = useDeleteCategory();
	const [editor, setEditor] = useState<EditorState>(null);
	const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

	const categories = categoriesQuery.data ?? [];
	const editingCategory =
		editor && editor !== "new"
			? categories.find((category) => category.id === editor)
			: undefined;

	return (
		<section aria-labelledby="admin-categories-title">
			<div className="mb-6 flex flex-wrap items-end justify-between gap-4">
				<div>
					<h1
						id="admin-categories-title"
						className="font-display text-3xl font-bold text-foreground"
					>
						Categorías
					</h1>
					<p className="mt-1 text-sm text-muted-foreground">
						Las categorías visibles aparecen en el inicio, en la sección
						«Encuentra lo que buscas».
					</p>
				</div>
				<Button
					type="button"
					variant="accent"
					size="lg"
					onClick={() => setEditor("new")}
				>
					<PlusIcon data-icon="inline-start" aria-hidden="true" />
					Nueva categoría
				</Button>
			</div>

			{categoriesQuery.isPending ? (
				<output className="block py-12 text-center text-muted-foreground">
					Cargando categorías…
				</output>
			) : categoriesQuery.isError ? (
				<p
					role="alert"
					className="rounded-xl border border-destructive/30 p-4 text-sm text-destructive"
				>
					{errorText(
						categoriesQuery.error,
						"No se pudieron cargar las categorías.",
					)}
				</p>
			) : categories.length === 0 ? (
				<p className="rounded-xl border border-dashed border-input p-10 text-center text-muted-foreground">
					Aún no hay categorías.
				</p>
			) : (
				<ul className="flex flex-col gap-2">
					{categories.map((category) => (
						<li
							key={category.id}
							className="flex flex-wrap items-center gap-3 rounded-2xl border border-border/70 bg-card p-3 shadow-card sm:flex-nowrap sm:gap-4"
						>
							{category.imageUrl ? (
								<img
									src={category.imageUrl}
									alt=""
									loading="lazy"
									className="h-14 w-20 shrink-0 rounded-lg bg-muted object-cover"
								/>
							) : (
								<span
									aria-hidden="true"
									className="flex h-14 w-20 shrink-0 items-center justify-center rounded-lg bg-primary font-display text-xl font-bold text-primary-foreground/50"
								>
									{category.name.slice(0, 1)}
								</span>
							)}
							<div className="min-w-0 flex-1">
								<p className="truncate font-semibold text-foreground">
									{category.name}
								</p>
								<p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
									<span className="tabular-nums">
										Orden {category.sortOrder}
									</span>
									<span aria-hidden="true">·</span>
									<span className="tabular-nums">
										{category.productCount}{" "}
										{category.productCount === 1 ? "producto" : "productos"}
									</span>
									<span aria-hidden="true">·</span>
									<span
										className={
											category.visible
												? "font-semibold text-success"
												: "font-semibold"
										}
									>
										{category.visible ? "Visible" : "Oculta"}
									</span>
								</p>
							</div>
							<div className="flex items-center gap-1">
								{confirmDeleteId === category.id ? (
									<>
										<Button
											type="button"
											variant="destructive"
											size="sm"
											disabled={deleteCategory.isPending}
											onClick={() =>
												deleteCategory.mutate(
													{ token, id: category.id },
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
											onClick={() => setEditor(category.id)}
										>
											Editar
										</Button>
										<Button
											type="button"
											variant="ghost"
											size="icon-sm"
											className="text-muted-foreground hover:text-destructive"
											aria-label={`Borrar ${category.name}`}
											onClick={() => setConfirmDeleteId(category.id)}
										>
											<Trash2Icon aria-hidden="true" />
										</Button>
									</>
								)}
							</div>
						</li>
					))}
				</ul>
			)}
			{deleteCategory.isError && (
				<p role="alert" className="mt-4 text-sm text-destructive">
					{errorText(deleteCategory.error, "No se pudo borrar la categoría.")}
				</p>
			)}
			<p className="mt-6 text-xs text-muted-foreground">
				Al borrar una categoría, sus productos quedan sin categoría (no se
				borran).
			</p>

			<Sheet
				open={editor !== null}
				onOpenChange={(open) => !open && setEditor(null)}
			>
				<SheetContent
					side="right"
					className="w-full gap-0 overflow-y-auto p-0 sm:max-w-lg"
				>
					<SheetHeader className="border-b px-6 py-5 text-left">
						<SheetTitle>
							{editor === "new" ? "Nueva categoría" : "Editar categoría"}
						</SheetTitle>
						<SheetDescription>
							Nombre, imagen y orden en el que aparece en la tienda.
						</SheetDescription>
					</SheetHeader>
					<div className="p-6">
						{editor === "new" ? (
							<CategoryEditor
								key="new"
								token={token}
								onDone={() => setEditor(null)}
							/>
						) : editingCategory ? (
							<CategoryEditor
								key={editingCategory.id}
								token={token}
								category={editingCategory}
								onDone={() => setEditor(null)}
							/>
						) : null}
					</div>
				</SheetContent>
			</Sheet>
		</section>
	);
}
