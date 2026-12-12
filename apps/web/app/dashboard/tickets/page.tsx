import { PagePlaceholder } from "@/app/components/PagePlaceholder";

export const metadata = { title: "Tickets" };

export default function TicketsPage() {
	return (
		<PagePlaceholder
			title="Tickets"
			description="Raise requests and follow them through to resolution."
			planned={[
				"Create a ticket for any department",
				"Filter by status, priority and assignee",
				"Requesters see their own tickets; specialists see their queues",
				"Comments, internal notes and activity history",
			]}
		/>
	);
}
