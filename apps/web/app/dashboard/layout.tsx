import { DashboardHeader } from "@/app/components/DashboardHeader";
import { auth } from "@/lib/auth";

export default async function DashboardLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	// proxy.ts guarantees a signed-in, onboarded user on this route.
	const session = await auth();

	return (
		<div className="relative isolate min-h-svh bg-linear-to-br from-background via-background-mid to-background-deep text-foreground">
			<DashboardHeader email={session?.user?.email} />
			{children}
		</div>
	);
}
