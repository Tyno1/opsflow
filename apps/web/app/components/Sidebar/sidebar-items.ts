import {
	Bell,
	ChartColumn,
	FolderTree,
	LayoutDashboard,
	type LucideIcon,
	Settings,
	ShieldCheck,
	Ticket,
	Users,
} from "lucide-react";
import { DASHBOARD_PATHS } from "@/lib/rbac/route-access";

export type SidebarItemConfig = {
	label: string;
	href: string;
	icon: LucideIcon;
	exact?: boolean;
};

export type SidebarGroup = {
	label: string;
	items: SidebarItemConfig[];
};

export const sidebarGroups: SidebarGroup[] = [
	{
		label: "Workspace",
		items: [
			{
				label: "Overview",
				href: DASHBOARD_PATHS.home,
				icon: LayoutDashboard,
				exact: true,
			},
			{ label: "Tickets", href: DASHBOARD_PATHS.tickets, icon: Ticket },
			{
				label: "Notifications",
				href: DASHBOARD_PATHS.notifications,
				icon: Bell,
			},
		],
	},
	{
		label: "Insights",
		items: [
			{
				label: "Analytics",
				href: DASHBOARD_PATHS.analytics,
				icon: ChartColumn,
			},
		],
	},
	{
		label: "Organization",
		items: [
			{ label: "Team", href: DASHBOARD_PATHS.team, icon: Users },
			{
				label: "Departments",
				href: DASHBOARD_PATHS.departments,
				icon: FolderTree,
			},
			{ label: "Settings", href: DASHBOARD_PATHS.settings, icon: Settings },
			{
				label: "Access log",
				href: DASHBOARD_PATHS.accessLog,
				icon: ShieldCheck,
			},
		],
	},
];
