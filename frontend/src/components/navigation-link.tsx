import { Link, useRouterState } from "@tanstack/react-router";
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
	const pathname = useRouterState({
		select: (state) => state.location.pathname,
	});
	const viewTransition = pathname === item.to ? false : undefined;

	if (item.to === "/productos") {
		return (
			<Link
				to="/productos"
				search={item.search}
				viewTransition={viewTransition}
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
			viewTransition={viewTransition}
			activeOptions={{ exact: item.to === "/" }}
			activeProps={activeProps}
			className={className}
			onClick={onClick}
		>
			{item.label}
		</Link>
	);
}
