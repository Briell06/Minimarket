import { useSyncExternalStore } from "react";

const DESKTOP_MEDIA_QUERY = "(min-width: 1024px)";

let mediaQueryList: MediaQueryList | null = null;

function getMediaQueryList() {
	if (typeof window === "undefined") {
		return null;
	}
	mediaQueryList ??= window.matchMedia(DESKTOP_MEDIA_QUERY);
	return mediaQueryList;
}

function subscribe(onStoreChange: () => void) {
	const query = getMediaQueryList();
	if (!query) {
		return () => {};
	}
	const handleChange = () => onStoreChange();
	query.addEventListener("change", handleChange);
	return () => query.removeEventListener("change", handleChange);
}

function getSnapshot() {
	return getMediaQueryList()?.matches ?? false;
}

function getServerSnapshot() {
	return false;
}

export function useIsDesktop() {
	return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
