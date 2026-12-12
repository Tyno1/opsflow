import type { Role } from "@repo/dtos";
import { canAccess } from "@/lib/rbac/route-access";
import { SidebarItem } from "./SidebarItem";
import { sidebarGroups } from "./sidebar-items";

export function Sidebar({ userRole }: { userRole: Role | null | undefined }) {
	const groups = sidebarGroups
		.map((group) => ({
			...group,
			items: group.items.filter((item) => canAccess(userRole, item.href)),
		}))
		.filter((group) => group.items.length > 0);

	return (
		<aside className="hidden border-r border-border-soft px-3 py-6 md:block">
			<nav aria-label="Dashboard" className="flex flex-col gap-6">
				{groups.map((group) => (
					<div key={group.label} className="flex flex-col gap-1">
						<p className="px-3 pb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">
							{group.label}
						</p>
						<ul className="flex flex-col gap-1">
							{group.items.map((item) => (
								<li key={item.href}>
									<SidebarItem
										label={item.label}
										href={item.href}
										exact={item.exact}
										icon={<item.icon aria-hidden />}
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
