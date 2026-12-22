import { ArrowUpIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "#/lib/utils";
import { reduceMotionPreferred } from "#/lib/view-transitions";
import { Button } from "./ui/button";

export interface BackToTopButtonProps {
	threshold?: number;
}

export function BackToTopButton({ threshold = 480 }: BackToTopButtonProps) {
	const [visible, setVisible] = useState(false);

	useEffect(() => {
		const updateVisibility = () => {
			setVisible(window.scrollY > threshold);
		};

		updateVisibility();
		window.addEventListener("scroll", updateVisibility, { passive: true });
		return () => window.removeEventListener("scroll", updateVisibility);
	}, [threshold]);

	function handleClick() {
		window.scrollTo({
			top: 0,
			behavior: reduceMotionPreferred() ? "auto" : "smooth",
		});
		document.getElementById("contenido")?.focus({ preventScroll: true });
	}

	return (
		<Button
			type="button"
			variant="accent"
			size="icon-xl"
			aria-label="Volver arriba"
			aria-hidden={!visible}
			tabIndex={visible ? undefined : -1}
			title="Volver arriba"
			className={cn(
				"fixed right-4 bottom-4 z-30 rounded-full shadow-[0_14px_30px_-14px_rgba(55,61,32,0.75)] transition-opacity duration-300 ease-out motion-reduce:transition-none sm:right-6 sm:bottom-6",
				visible ? "opacity-100" : "pointer-events-none opacity-0",
			)}
			onClick={handleClick}
		>
			<ArrowUpIcon aria-hidden="true" />
		</Button>
	);
}
