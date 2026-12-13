"use client";
import type { Role } from "@repo/dtos";
import { cn } from "@repo/ui/lib/utils";
import { useState } from "react";
import { DashboardHeader } from "../DashboardHeader";
import { Sidebar } from "../Sidebar";

type DashboardLayoutProps = {
	userEmail: string;
	organizationName: string | undefined;
	children: React.ReactNode;
	userRole: Role | null | undefined;
};
export function DashboardLayoutClient({
	userEmail,
	organizationName,
	children,
	userRole,
}: DashboardLayoutProps) {
	const [expanded, setExpanded] = useState<boolean>(true);

	return (
		<div className="relative isolate flex min-h-svh flex-col bg-linear-to-br from-background via-background-mid to-background-deep text-foreground">
			<DashboardHeader organizationName={organizationName} email={userEmail} />
			<div
				className={cn(
					"flex-1 md:grid md:transition-[grid-template-columns] md:duration-200 md:ease-out motion-reduce:transition-none",
					expanded
						? "md:grid-cols-[15rem_minmax(0,1fr)]"
						: "md:grid-cols-[4rem_minmax(0,1fr)]",
				)}
			>
				<Sidebar
					userRole={userRole}
					expanded={expanded}
					setExpanded={setExpanded}
				/>
				<div className="min-w-0">{children}</div>
			</div>
		</div>
	);
}
