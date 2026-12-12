import Link from "next/link";
import { ThemeToggle } from "../ThemeToggle";
import { UserMenu } from "./UserMenu";

type DashboardHeaderProps = {
	email: string;
	organizationName?: string;
};

export function DashboardHeader({
	email,
	organizationName,
}: DashboardHeaderProps) {
	return (
		<header className="sticky top-0 z-20 flex items-center justify-between border-b border-border-soft px-6 py-4 backdrop-blur md:px-10">
			<Link
				href="/dashboard"
				className="font-display text-[1.15rem] font-semibold tracking-tight text-foreground md:text-lg"
			>
				Opsflow
				{organizationName && (
					<span className="text-primary">{` | ${organizationName}`}</span>
				)}
			</Link>
			<div className="flex items-center gap-2">
				<ThemeToggle />
				<UserMenu email={email} />
			</div>
		</header>
	);
}
