import { redirect } from "next/navigation";
import { DashboardHeader } from "@/app/components/DashboardHeader";
import { auth } from "@/lib/auth";

export default async function DashboardLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	const session = await auth();

	//if (!session?.user) redirect("/auth/sign-in");

	return (
		<div className="relative isolate min-h-svh bg-linear-to-br from-background via-background-mid to-background-deep text-foreground">
			<DashboardHeader email={session?.user?.email} />
			{children}
		</div>
	);
}
