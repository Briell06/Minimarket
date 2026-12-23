import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { LockKeyholeIcon, LogOutIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "#/components/ui/button";
import { Field, FieldError, FieldLabel } from "#/components/ui/field";
import { Input } from "#/components/ui/input";
import {
	errorText,
	isUnauthorizedError,
	useAdminSession,
	useAdminSessionHydration,
} from "#/lib/admin-session";
import { apiQueryKeys, useLoginAdmin } from "#/lib/queries";
import { buildPageHead, SITE_NAME } from "#/lib/seo";

/**
 * Panel de administración. No está enlazado desde la tienda: se entra
 * escribiendo /admin en la barra de direcciones.
 */
export const Route = createFileRoute("/admin")({
	head: () =>
		buildPageHead({
			title: `Administración | ${SITE_NAME}`,
			description: "Panel de administración.",
			noindex: true,
			nofollow: true,
		}),
	component: AdminLayout,
});

const adminNavLinkClassName =
	"inline-flex min-h-10 items-center rounded-md px-3 text-sm font-semibold text-foreground/75 transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function AdminLayout() {
	useAdminSessionHydration();
	const hydrated = useAdminSession((state) => state.hydrated);
	const token = useAdminSession((state) => state.token);
	const signOut = useAdminSession((state) => state.signOut);
	const queryClient = useQueryClient();

	// Cualquier 401 del backend (token caducado o firma inválida) cierra la sesión.
	useEffect(() => {
		const handle = (error: unknown) => {
			if (isUnauthorizedError(error)) {
				signOut();
			}
		};
		const unsubscribeQueries = queryClient
			.getQueryCache()
			.subscribe((event) => {
				if (event.type === "updated" && event.action.type === "error") {
					handle(event.action.error);
				}
			});
		const unsubscribeMutations = queryClient
			.getMutationCache()
			.subscribe((event) => {
				if (event.type === "updated" && event.action.type === "error") {
					handle(event.action.error);
				}
			});
		return () => {
			unsubscribeQueries();
			unsubscribeMutations();
		};
	}, [queryClient, signOut]);

	function handleSignOut() {
		signOut();
		queryClient.removeQueries({ queryKey: apiQueryKeys.admin.all });
	}

	if (!hydrated) {
		return (
			<output className="mx-auto block max-w-md px-4 py-24 text-center text-muted-foreground">
				Cargando…
			</output>
		);
	}

	if (!token) {
		return <AdminLogin />;
	}

	return (
		<div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
			<header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
				<div className="flex flex-wrap items-center gap-2">
					<span className="mr-3 font-display text-2xl font-bold text-foreground">
						Admin
					</span>
					<nav aria-label="Administración" className="flex flex-wrap gap-1">
						<Link
							to="/admin/productos"
							className={adminNavLinkClassName}
							activeProps={{ className: "bg-muted text-foreground" }}
						>
							Productos
						</Link>
						<Link
							to="/admin/categorias"
							className={adminNavLinkClassName}
							activeProps={{ className: "bg-muted text-foreground" }}
						>
							Categorías
						</Link>
						<Link
							to="/admin/tasa"
							className={adminNavLinkClassName}
							activeProps={{ className: "bg-muted text-foreground" }}
						>
							Tasa de cambio
						</Link>
					</nav>
				</div>
				<Button type="button" variant="outline" onClick={handleSignOut}>
					<LogOutIcon data-icon="inline-start" aria-hidden="true" />
					Salir
				</Button>
			</header>
			<Outlet />
		</div>
	);
}

function AdminLogin() {
	const signIn = useAdminSession((state) => state.signIn);
	const login = useLoginAdmin();
	const [password, setPassword] = useState("");

	return (
		<div className="mx-auto w-full max-w-sm px-4 py-20">
			<div className="rounded-3xl border border-border/70 bg-card p-6 shadow-card sm:p-8">
				<div className="mb-6 flex items-center gap-3">
					<span className="flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground">
						<LockKeyholeIcon className="size-5" aria-hidden="true" />
					</span>
					<h1 className="font-display text-2xl font-bold text-foreground">
						Administración
					</h1>
				</div>
				<form
					className="flex flex-col gap-4"
					onSubmit={(event) => {
						event.preventDefault();
						if (!password) return;
						login.mutate(password, {
							onSuccess: (response) => {
								signIn(response.token, response.expiresInHours);
								setPassword("");
							},
						});
					}}
				>
					<Field data-invalid={login.isError || undefined} className="gap-2">
						<FieldLabel htmlFor="admin-password">Contraseña</FieldLabel>
						<Input
							id="admin-password"
							type="password"
							autoComplete="current-password"
							value={password}
							className="h-11 bg-background"
							aria-invalid={login.isError}
							aria-describedby={login.isError ? "admin-login-error" : undefined}
							onChange={(event) => setPassword(event.target.value)}
						/>
						{login.isError && (
							<FieldError id="admin-login-error" className="p-0">
								{isUnauthorizedError(login.error) ||
								/invalid credentials/i.test(errorText(login.error))
									? "Contraseña incorrecta."
									: errorText(login.error)}
							</FieldError>
						)}
					</Field>
					<Button
						type="submit"
						size="xl"
						className="w-full font-semibold"
						disabled={!password || login.isPending}
					>
						{login.isPending ? "Entrando…" : "Entrar"}
					</Button>
				</form>
			</div>
		</div>
	);
}
