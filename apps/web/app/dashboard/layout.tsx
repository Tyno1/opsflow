import { unstable_rethrow } from "next/navigation";
import { DashboardHeader } from "@/app/components/DashboardHeader";
import { getOrganisation } from "@/lib/api/organisation/getOrganisation";
import { requireSession } from "@/lib/session";

export default async function DashboardLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	const session = await requireSession();
	const organisation = await getOrganisation().catch((error) => {
		unstable_rethrow(error);
		return null;
	});

	return (
		<div className="relative isolate min-h-svh bg-linear-to-br from-background via-background-mid to-background-deep text-foreground">
			<DashboardHeader
				organisationName={organisation?.name}
				email={session.user.email}
			/>
			{children}
		</div>
	);
}
