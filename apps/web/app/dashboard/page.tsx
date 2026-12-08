import { MButton } from "@repo/ui/components/atoms/MButton/MButton";
import { MFlex } from "@repo/ui/components/atoms/MFlex/MFlex";
import { MHeading } from "@repo/ui/components/atoms/MHeading/MHeading";
import { MCard } from "@repo/ui/components/molecules/MCard/MCard";
import { PlusIcon } from "lucide-react";
import { Container } from "@/app/components/Container";
import { statusClassName } from "@/app/components/Home/home-content";
import { auth } from "@/lib/auth";
import { queues, recentTickets, stats } from "./dashboard-content";

export const metadata = { title: "Dashboard" };

const maxQueue = Math.max(...queues.map((queue) => queue.open));

export default async function DashboardPage() {
	const session = await auth();
	console.log(session);
	
	return (
		<Container className="mx-auto flex max-w-6xl flex-col gap-8 py-8 md:py-10">
			<MFlex
				direction="col"
				gap="md"
				className="sm:flex-row sm:items-end sm:justify-between"
			>
				<div>
					<MHeading as="h1" size="h3">
						Dashboard
					</MHeading>
					<p className="mt-1 mb-0 text-sm text-muted-foreground">
						What needs attention across your queues today.
					</p>
				</div>
				<MButton startIcon={<PlusIcon />}>New ticket</MButton>
			</MFlex>

			<section
				aria-label="Summary"
				className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
			>
				{stats.map((stat) => (
					<MCard key={stat.label} size="sm" title={stat.label}>
						<p className="m-0 font-display text-3xl font-semibold tracking-tight">
							{stat.value}
						</p>
						<p className="mt-1 mb-0 text-xs text-subtle-foreground">
							{stat.note}
						</p>
					</MCard>
				))}
			</section>

			<div className="grid gap-4 lg:grid-cols-3">
				<MCard
					className="lg:col-span-2"
					title={
						<MHeading as="h2" context="card" size="h3">
							Recent tickets
						</MHeading>
					}
					description="Latest activity across your queues"
				>
					<ul className="m-0 grid list-none p-0">
						{recentTickets.map((ticket) => (
							<li
								key={ticket.id}
								className="grid grid-cols-[auto_1fr_auto] items-center gap-3 border-b border-border-soft py-3 last:border-b-0"
							>
								<span
									className={`size-2.5 rounded-full ${statusClassName[ticket.status]}`}
								/>
								<div className="grid min-w-0 gap-0.5">
									<span className="truncate text-sm font-medium">
										{ticket.label}
									</span>
									<span className="truncate text-xs text-subtle-foreground">
										<span className="font-mono">{ticket.id}</span> ·{" "}
										{ticket.path} ·{" "}
										<span className="capitalize">{ticket.status}</span>
									</span>
								</div>
								<div className="grid justify-items-end gap-0.5">
									<span className="font-mono text-[0.68rem] text-tag">
										{ticket.priority}
									</span>
									<span className="text-xs text-faint-foreground">
										{ticket.updated}
									</span>
								</div>
							</li>
						))}
					</ul>
				</MCard>

				<MCard
					title={
						<MHeading as="h2" context="card" size="h3">
							Queues
						</MHeading>
					}
					description="Open tickets by team"
				>
					<ul className="m-0 grid list-none gap-4 p-0">
						{queues.map((queue) => (
							<li key={queue.name} className="grid gap-1.5">
								<MFlex justify="between" gap="sm" className="text-sm">
									<span className="font-medium">{queue.name}</span>
									<span className="font-mono text-xs text-muted-foreground">
										{queue.open}
									</span>
								</MFlex>
								<div className="h-1.5 overflow-hidden rounded-full bg-muted">
									<div
										className="h-full rounded-full bg-primary"
										style={{ width: `${(queue.open / maxQueue) * 100}%` }}
									/>
								</div>
							</li>
						))}
					</ul>
				</MCard>
			</div>
		</Container>
	);
}
