import { PagePlaceholder } from "@/app/components/PagePlaceholder";

export const metadata = { title: "Analytics" };

export default function AnalyticsPage() {
	return (
		<PagePlaceholder
			title="Analytics"
			description="How your teams are handling demand."
			planned={[
				"Ticket volume and backlog by department",
				"Response and resolution times",
				"Specialist workload",
			]}
		/>
	);
}
