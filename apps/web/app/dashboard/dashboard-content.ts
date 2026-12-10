// Placeholder data for the dashboard boilerplate. Replace with API calls.

import type { TicketStatus } from "@/app/components/StatusDot";

export const stats = [
	{ label: "Open tickets", value: "24", note: "+3 since yesterday" },
	{ label: "Waiting on requester", value: "7", note: "2 over 48 hours" },
	{ label: "Resolved this week", value: "58", note: "+12% vs last week" },
	{ label: "Avg. first response", value: "38m", note: "Target: 1h" },
] as const;

export const recentTickets: {
	id: string;
	label: string;
	path: string;
	priority: string;
	status: TicketStatus;
	updated: string;
}[] = [
	{
		id: "OPS-1042",
		label: "Laptop cannot join VPN",
		path: "Incident · IT · Network",
		priority: "P2",
		status: "open",
		updated: "12m ago",
	},
	{
		id: "OPS-1041",
		label: "New starter access pack",
		path: "Request · People · Onboarding",
		priority: "P3",
		status: "waiting",
		updated: "1h ago",
	},
	{
		id: "OPS-1039",
		label: "Meeting room display offline",
		path: "Incident · Facilities · AV",
		priority: "P3",
		status: "open",
		updated: "3h ago",
	},
	{
		id: "OPS-1036",
		label: "Printer queue stalled",
		path: "Incident · Facilities · Print",
		priority: "P4",
		status: "resolved",
		updated: "Yesterday",
	},
];

export const queues = [
	{ name: "IT", open: 11 },
	{ name: "People", open: 6 },
	{ name: "Facilities", open: 5 },
	{ name: "Finance", open: 2 },
] as const;
