import { useCallback, useEffect, useState } from "react";

const ADDED_FEEDBACK_DURATION_MS = 1800;

export function useAddedFeedback() {
	const [addedSignal, setAddedSignal] = useState(0);

	useEffect(() => {
		if (addedSignal === 0) {
			return;
		}

		const timeout = window.setTimeout(
			() => setAddedSignal(0),
			ADDED_FEEDBACK_DURATION_MS,
		);
		return () => window.clearTimeout(timeout);
	}, [addedSignal]);

	const markAdded = useCallback(() => {
		setAddedSignal((signal) => signal + 1);
	}, []);

	const resetAdded = useCallback(() => {
		setAddedSignal(0);
	}, []);

	return {
		added: addedSignal > 0,
		markAdded,
		resetAdded,
	};
}
