import { PagePlaceholder } from "@/app/components/PagePlaceholder";

export const metadata = { title: "Notifications" };

export default function NotificationsPage() {
	return (
		<PagePlaceholder
			title="Notifications"
			description="Updates about tickets you raised or work on."
			planned={[
				"Email notifications sent to you",
				"Which were suppressed because you were already viewing the ticket",
			]}
		/>
	);
}
