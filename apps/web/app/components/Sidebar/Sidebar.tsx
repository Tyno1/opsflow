"use client";

import type { Role } from "@repo/dtos";
import { MDivider, MIconButton } from "@repo/ui/components/atoms";
import { cn } from "@repo/ui/lib/utils";
import { ArrowLeftToLine, ArrowRightToLine } from "lucide-react";
import type { Dispatch, SetStateAction } from "react";
import { canAccess } from "@/lib/rbac/route-access";
import { SidebarItem } from "./SidebarItem";
import { sidebarGroups } from "./sidebar-items";

type SidebarProps = {
	userRole: Role | null | undefined;
	expanded: boolean;
	setExpanded: Dispatch<SetStateAction<boolean>>;
};

export function Sidebar({ userRole, expanded, setExpanded }: SidebarProps) {
	const groups = sidebarGroups
		.map((group) => ({
			...group,
			items: group.items.filter((item) => canAccess(userRole, item.href)),
		}))
		.filter((group) => group.items.length > 0);

	return (
		<aside className="hidden flex-col gap-4 overflow-hidden border-r border-border-soft px-3 py-6 md:flex">
			<div className="flex justify-end">
				<MIconButton
					label={expanded ? "Collapse sidebar" : "Expand sidebar"}
					icon={expanded ? <ArrowLeftToLine /> : <ArrowRightToLine />}
					aria-expanded={expanded}
					aria-controls="dashboard-sidebar-nav"
					onClick={() => setExpanded((prev) => !prev)}
				/>
			</div>
			<nav
				id="dashboard-sidebar-nav"
				aria-label="Dashboard"
				className="flex flex-col gap-4"
			>
				{groups.map((group, index) => (
					<div key={group.label} className="flex flex-col gap-1">
						{index > 0 ? <MDivider tone="soft" className="mb-3" /> : null}
						<p
							className={cn(
								"m-0 whitespace-nowrap px-3 pb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground transition-opacity duration-200 motion-reduce:transition-none",
								!expanded && "opacity-0",
							)}
						>
							{group.label}
						</p>
						<ul className="m-0 flex list-none flex-col gap-1 p-0">
							{group.items.map((item) => (
								<li key={item.href}>
									<SidebarItem
										label={item.label}
										href={item.href}
										exact={item.exact}
										icon={<item.icon aria-hidden />}
										expanded={expanded}
									/>
								</li>
							))}
						</ul>
					</div>
				))}
			</nav>
		</aside>
	);
}
