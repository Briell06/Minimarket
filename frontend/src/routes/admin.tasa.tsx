import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { AdminTextField } from "#/components/admin/admin-fields";
import { Button } from "#/components/ui/button";
import { errorText, useAdminToken } from "#/lib/admin-session";
import { formatCup } from "#/lib/format";
import { exchangeRateQueryOptions, useSetExchangeRate } from "#/lib/queries";
import { getExchangeRate } from "#/lib/server-functions";

export const Route = createFileRoute("/admin/tasa")({
	component: AdminExchangeRatePage,
});

const EXAMPLE_PRICES_USD = [1, 4.5, 12.99] as const;

function parseRate(value: string) {
	const normalized = value.trim().replace(",", ".");
	return normalized === "" ? Number.NaN : Number(normalized);
}

const dateFormatter = new Intl.DateTimeFormat("es-ES", {
	dateStyle: "medium",
	timeStyle: "short",
});

function AdminExchangeRatePage() {
	const token = useAdminToken();
	const fetchExchangeRate = useServerFn(getExchangeRate);
	const rateQuery = useQuery({
		...exchangeRateQueryOptions(fetchExchangeRate),
		// En el panel siempre se muestra el valor guardado más reciente.
		staleTime: 0,
	});
	const saveRate = useSetExchangeRate();
	const [value, setValue] = useState("");
	const [error, setError] = useState<string | undefined>();
	const [saved, setSaved] = useState(false);

	const current = rateQuery.data?.usdToCup ?? null;

	// Rellena el campo con la tasa guardada al cargarla.
	useEffect(() => {
		if (rateQuery.isSuccess) {
			setValue(current === null ? "" : String(current));
		}
	}, [rateQuery.isSuccess, current]);

	const preview = parseRate(value);
	const previewValid = Number.isFinite(preview) && preview > 0;

	function save(usdToCup: number | null) {
		setSaved(false);
		saveRate.mutate({ token, usdToCup }, { onSuccess: () => setSaved(true) });
	}

	function handleSubmit(event: React.FormEvent) {
		event.preventDefault();
		if (!previewValid || preview > 1_000_000) {
			setError("Escribe cuántos CUP vale 1 USD (un número mayor que 0).");
			return;
		}
		setError(undefined);
		save(preview);
	}

	return (
		<section aria-labelledby="admin-rate-title" className="max-w-xl">
			<h1
				id="admin-rate-title"
				className="font-display text-3xl font-bold text-foreground"
			>
				Tasa de cambio
			</h1>
			<p className="mt-1 text-sm text-muted-foreground">
				Los precios se guardan en USD. La tienda y el mensaje de WhatsApp los
				muestran en CUP con esta tasa.
			</p>

			<div className="mt-6 rounded-2xl border border-border/70 bg-card p-5 shadow-card sm:p-6">
				<p className="text-sm text-muted-foreground">Tasa actual</p>
				{rateQuery.isPending ? (
					<p className="mt-1 text-muted-foreground">Cargando…</p>
				) : rateQuery.isError ? (
					<p role="alert" className="mt-1 text-sm text-destructive">
						{errorText(rateQuery.error, "No se pudo cargar la tasa.")}
					</p>
				) : current === null ? (
					<p className="mt-1 font-semibold text-foreground">
						Sin tasa: la tienda muestra los precios solo en USD.
					</p>
				) : (
					<>
						<p className="mt-1 font-display text-3xl font-bold text-foreground tabular-nums">
							1 USD = {current} CUP
						</p>
						{rateQuery.data && (
							<p className="mt-1 text-xs text-muted-foreground">
								Actualizada el{" "}
								{dateFormatter.format(new Date(rateQuery.data.updatedAt))}
							</p>
						)}
					</>
				)}

				<form
					noValidate
					onSubmit={handleSubmit}
					className="mt-6 flex flex-col gap-4"
				>
					<AdminTextField
						id="admin-rate"
						label="CUP por 1 USD"
						inputMode="decimal"
						placeholder="Ej.: 390"
						value={value}
						error={error}
						onChange={(event) => {
							setValue(event.target.value);
							setSaved(false);
						}}
					/>

					{previewValid && (
						<ul className="flex flex-col gap-1 rounded-xl bg-muted/60 p-3 text-sm text-muted-foreground tabular-nums">
							{EXAMPLE_PRICES_USD.map((usd) => (
								<li key={usd}>
									${usd.toFixed(2)} USD → {formatCup(usd, preview)}
								</li>
							))}
						</ul>
					)}

					{saveRate.isError && (
						<p role="alert" className="text-sm text-destructive">
							{errorText(saveRate.error, "No se pudo guardar la tasa.")}
						</p>
					)}
					{saved && !saveRate.isError && (
						<output className="text-sm font-semibold text-success">
							Tasa guardada. Los clientes la verán en unos minutos.
						</output>
					)}

					<div className="flex flex-wrap gap-2">
						<Button
							type="submit"
							variant="accent"
							size="lg"
							disabled={saveRate.isPending}
						>
							{saveRate.isPending ? "Guardando…" : "Guardar tasa"}
						</Button>
						{current !== null && (
							<Button
								type="button"
								variant="outline"
								size="lg"
								disabled={saveRate.isPending}
								onClick={() => save(null)}
							>
								Quitar tasa (solo USD)
							</Button>
						)}
					</div>
				</form>
			</div>
		</section>
	);
}
