import { PagePlaceholder } from "@/app/components/PagePlaceholder";

export const metadata = { title: "Team" };

export default function TeamPage() {
	return (
		<PagePlaceholder
			title="Team"
			description="People in your organization and their roles."
			planned={[
				"List members and change their roles",
				"Invite teammates by email and revoke pending invites",
				"Deactivate people who have left",
			]}
		/>
	);
}
