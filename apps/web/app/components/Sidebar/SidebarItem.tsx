"use client";

import { cn } from "@repo/ui/lib/utils";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { matchesPath } from "@/lib/rbac/route-access";

type SidebarItemProps = {
	label: string;
	href: string;
	icon: ReactNode;
	exact?: boolean;
	expanded: boolean;
};

export function SidebarItem({
	label,
	href,
	icon,
	exact = false,
	expanded,
}: SidebarItemProps) {
	const pathname = usePathname();
	const active = exact ? pathname === href : matchesPath(pathname, href);

	return (
		<Link
			href={href}
			aria-current={active ? "page" : undefined}
			title={expanded ? undefined : label}
			className={cn(
				"flex w-full items-center rounded-md px-3 py-2 text-sm font-medium transition-colors [&_svg]:size-4 [&_svg]:shrink-0",
				active
					? "bg-primary/10 text-foreground [&_svg]:text-primary-bright"
					: "text-muted-foreground hover:bg-primary/10 hover:text-foreground",
			)}
		>
			{icon}
			<span
				className={cn(
					"overflow-hidden whitespace-nowrap transition-[max-width,opacity,margin] duration-200 ease-out motion-reduce:transition-none",
					expanded ? "ml-3 max-w-40 opacity-100" : "ml-0 max-w-0 opacity-0",
				)}
			>
				{label}
			</span>
		</Link>
	);
}
