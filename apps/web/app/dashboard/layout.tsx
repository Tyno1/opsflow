import { unstable_rethrow } from "next/navigation";
import { DashboardHeader } from "@/app/components/DashboardHeader";
import { getCurrentOrganization } from "@/lib/api/organization/getCurrentOrganization";
import { requireSession } from "@/lib/session";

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
		<div className="relative isolate min-h-svh bg-linear-to-br from-background via-background-mid to-background-deep text-foreground">
			<DashboardHeader
				organizationName={organization?.name}
				email={session.user.email}
			/>
			{children}
		</div>
	);
}
