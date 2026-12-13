import { unstable_rethrow } from "next/navigation";
import { getCurrentOrganization } from "@/lib/api/organization/getCurrentOrganization";
import { requireSession } from "@/lib/session";
import { DashboardLayoutClient } from "../components/DashboardLayoutClient/DashboardLayoutClient";

export default async function DashboardLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	const session = await requireSession();
	const organization = await getCurrentOrganization().catch((error) => {
		unstable_rethrow(error);
		return null;
	});

	return (
		<DashboardLayoutClient
			organizationName={organization?.name}
			userEmail={session.user.email}
			userRole={session.user.role}
		>
			{children}
		</DashboardLayoutClient>
	);
}
