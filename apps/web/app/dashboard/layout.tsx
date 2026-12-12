import { unstable_rethrow } from "next/navigation";
import { DashboardHeader } from "@/app/components/DashboardHeader";
import { Sidebar } from "@/app/components/Sidebar";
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
		<div className="relative isolate flex min-h-svh flex-col bg-linear-to-br from-background via-background-mid to-background-deep text-foreground">
			<DashboardHeader
				organizationName={organization?.name}
				email={session.user.email}
			/>
			<div className="flex-1 md:grid md:grid-cols-[15rem_minmax(0,1fr)]">
				<Sidebar userRole={session.user.role} />
				<div className="min-w-0">{children}</div>
			</div>
		</div>
	);
}
