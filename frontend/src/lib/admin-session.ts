import { useEffect } from "react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export const ADMIN_SESSION_KEY = "boommarket-admin";

interface AdminSessionState {
	token: string | null;
	/** Epoch ms en el que caduca el token (el backend emite tokens de 8 h). */
	expiresAt: number | null;
	hydrated: boolean;
	signIn: (token: string, expiresInHours: number) => void;
	signOut: () => void;
}

/**
 * Sesión del panel admin. Se guarda en sessionStorage: se pierde al cerrar la
 * pestaña y nunca se comparte con otras pestañas ni se envía en una URL.
 */
export const useAdminSession = create<AdminSessionState>()(
	persist(
		(set) => ({
			token: null,
			expiresAt: null,
			hydrated: false,
			signIn: (token, expiresInHours) =>
				set({ token, expiresAt: Date.now() + expiresInHours * 60 * 60 * 1000 }),
			signOut: () => set({ token: null, expiresAt: null }),
		}),
		{
			name: ADMIN_SESSION_KEY,
			storage: createJSONStorage(() => sessionStorage),
			partialize: (state) => ({
				token: state.token,
				expiresAt: state.expiresAt,
			}),
			skipHydration: true,
			onRehydrateStorage: () => (state) => {
				if (state?.expiresAt && state.expiresAt <= Date.now()) {
					state.signOut();
				}
				useAdminSession.setState({ hydrated: true });
			},
		},
	),
);

export function useAdminSessionHydration() {
	useEffect(() => {
		if (useAdminSession.persist.hasHydrated()) {
			useAdminSession.setState({ hydrated: true });
			return;
		}
		void useAdminSession.persist.rehydrate();
	}, []);
}

/** Token vigente (string vacío si no hay sesión: los hooks admin se desactivan). */
export function useAdminToken() {
	return useAdminSession((state) => state.token ?? "");
}

/**
 * Las server functions no conservan la clase `ApiError`, así que el 401 se
 * detecta también por el texto del mensaje.
 */
export function isUnauthorizedError(error: unknown) {
	if (!error || typeof error !== "object") {
		return false;
	}
	if ("status" in error && error.status === 401) {
		return true;
	}
	return (
		"message" in error &&
		typeof error.message === "string" &&
		/\b401\b|unauthori[sz]ed/i.test(error.message)
	);
}

export function errorText(error: unknown, fallback = "Algo salió mal.") {
	if (error instanceof Error && error.message) {
		return error.message;
	}
	if (
		error &&
		typeof error === "object" &&
		"message" in error &&
		typeof error.message === "string"
	) {
		return error.message;
	}
	return fallback;
}
