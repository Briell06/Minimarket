import { Link } from "@tanstack/react-router";
import type { MouseEventHandler } from "react";
import type { NavigationItem } from "#/lib/navigation";

export interface NavigationLinkProps {
	item: NavigationItem;
	className: string;
	activeClassName: string;
	onClick?: MouseEventHandler<HTMLAnchorElement>;
}

export function NavigationLink({
	item,
	className,
	activeClassName,
	onClick,
}: NavigationLinkProps) {
	const activeProps = { className: activeClassName };

	if (item.to === "/productos") {
		return (
			<Link
				to="/productos"
				search={item.search}
				activeOptions={{ includeSearch: true, explicitUndefined: true }}
				activeProps={activeProps}
				className={className}
				onClick={onClick}
			>
				{item.label}
			</Link>
		);
	}

	return (
		<Link
			to={item.to}
			activeOptions={{ exact: item.to === "/" }}
			activeProps={activeProps}
			className={className}
			onClick={onClick}
		>
			{item.label}
		</Link>
	);
}
