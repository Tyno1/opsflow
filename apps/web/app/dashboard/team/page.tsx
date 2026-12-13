import { MCard } from "@repo/ui/components/molecules";
import {
	DashboardContainer,
	DashboardHeading,
} from "@/components/DashboardPageReusable";
import { PendingInvites } from "@/components/Team";
import { getCurrentOrganization } from "@/lib/api/organization/getCurrentOrganization";
import { listInvites } from "@/lib/api/organization/listInvites";

export const metadata = { title: "Team" };

export default async function TeamPage() {
	const [organization, invites] = await Promise.all([
		getCurrentOrganization(),
		listInvites("PENDING"),
	]);
	const now = Date.now();
	const pendingInvites = invites.filter(
		(invite) => Date.parse(invite.expiresAt) > now,
	);

	return (
		<DashboardContainer>
			<DashboardHeading
				title="Team"
				description="Invite people to your organization and manage their roles and access."
			/>

			<PendingInvites
				invites={pendingInvites}
				organizationName={organization.name}
				now={now}
			/>

			<MCard
				width="full"
				title="Members"
				description="Coming soon: search, filter and manage your members' roles and access."
			/>
		</DashboardContainer>
	);
}
