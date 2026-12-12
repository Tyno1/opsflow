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
};

export function SidebarItem({
	label,
	href,
	icon,
	exact = false,
}: SidebarItemProps) {
	const pathname = usePathname();
	const active = exact ? pathname === href : matchesPath(pathname, href);

	return (
		<Link
			href={href}
			aria-current={active ? "page" : undefined}
			className={cn(
				"flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition [&_svg]:size-4",
				active
					? "bg-primary/10 text-foreground [&_svg]:text-primary-bright"
					: "text-muted-foreground hover:bg-primary/10 hover:text-foreground",
			)}
		>
			{icon}
			{label}
		</Link>
	);
}
