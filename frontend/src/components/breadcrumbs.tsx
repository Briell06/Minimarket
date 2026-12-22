import { Link } from "@tanstack/react-router";
import { Fragment } from "react";
import type { ProductSearch } from "#/lib/product-search";
import { emptyProductSearch } from "#/lib/product-search";

export interface BreadcrumbItem {
	label: string;
	to?: "/" | "/productos";
	search?: ProductSearch;
}

export interface BreadcrumbsProps {
	items: readonly BreadcrumbItem[];
	className?: string;
}

const breadcrumbLinkClassName =
	"rounded-sm underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function Breadcrumbs({ items, className }: BreadcrumbsProps) {
	return (
		<nav aria-label="Migas de pan" className={className}>
			<ol className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
				{items.map((item, index) => {
					const isLast = index === items.length - 1;
					const key = `${item.to ?? "current"}-${item.label}`;

					return (
						<Fragment key={key}>
							{index > 0 && <li aria-hidden="true">/</li>}
							<li
								aria-current={isLast ? "page" : undefined}
								className={
									isLast
										? "line-clamp-1 font-semibold text-foreground"
										: undefined
								}
							>
								{isLast || !item.to ? (
									item.label
								) : item.to === "/productos" ? (
									<Link
										to="/productos"
										search={item.search ?? emptyProductSearch}
										className={breadcrumbLinkClassName}
									>
										{item.label}
									</Link>
								) : (
									<Link to="/" className={breadcrumbLinkClassName}>
										{item.label}
									</Link>
								)}
							</li>
						</Fragment>
					);
				})}
			</ol>
		</nav>
	);
}
