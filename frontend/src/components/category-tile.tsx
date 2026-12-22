import { Link } from "@tanstack/react-router";
import { cn } from "#/lib/utils";

export interface CategoryTileProps {
	slug: string;
	title: string;
	description: string;
	imageSrc?: string;
	imageWidth?: number;
	imageHeight?: number;
	featured?: boolean;
}

const categoryLinkClassName =
	"group relative flex flex-col justify-end overflow-hidden rounded-2xl bg-primary text-primary-foreground transition-[translate,box-shadow] duration-300 ease-out motion-safe:hover:-translate-y-1 hover:shadow-[0_24px_52px_-30px_rgba(55,61,32,0.55)] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background";

const categoryImageClassName =
	"absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]";

const categoryOverlayClassName =
	"absolute inset-0 bg-gradient-to-t from-primary via-primary/60 to-primary/0";

export function CategoryTile({
	slug,
	title,
	description,
	imageSrc,
	imageWidth,
	imageHeight,
	featured = false,
}: CategoryTileProps) {
	return (
		<Link
			to="/productos"
			search={{ category: slug }}
			className={cn(
				categoryLinkClassName,
				featured
					? "min-h-88 sm:col-span-2 lg:col-span-6 lg:row-span-2 lg:min-h-0"
					: "min-h-56 lg:col-span-3 lg:min-h-0",
			)}
		>
			{imageSrc ? (
				<>
					<img
						src={imageSrc}
						alt=""
						width={imageWidth}
						height={imageHeight}
						loading="lazy"
						decoding="async"
						className={categoryImageClassName}
					/>
					<div aria-hidden="true" className={categoryOverlayClassName} />
				</>
			) : (
				<>
					<div
						aria-hidden="true"
						className="absolute inset-0 bg-linear-to-br from-primary via-primary/80 to-secondary"
					/>
					<span
						aria-hidden="true"
						className="pointer-events-none absolute -top-6 -right-2 font-display text-[10rem] leading-none font-bold text-primary-foreground/10 transition-transform duration-700 ease-out motion-safe:group-hover:scale-105"
					>
						{title.slice(0, 1)}
					</span>
					<div aria-hidden="true" className={categoryOverlayClassName} />
				</>
			)}
			<div
				className={cn(
					"relative flex flex-col",
					featured ? "gap-1.5 p-6 sm:p-7" : "gap-1 p-5",
				)}
			>
				<h3
					className={cn(
						"font-display font-bold",
						featured
							? "text-2xl tracking-[-0.02em] sm:text-3xl"
							: "text-xl tracking-[-0.015em] sm:text-2xl",
					)}
				>
					{title}
				</h3>
				<p
					className={cn(
						"text-sm leading-6 text-primary-foreground/85",
						featured && "max-w-sm",
					)}
				>
					{description}
				</p>
			</div>
		</Link>
	);
}
