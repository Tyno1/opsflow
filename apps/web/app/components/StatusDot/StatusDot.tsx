export type TicketStatus = "open" | "waiting" | "resolved";

const statusClassName: Record<TicketStatus, string> = {
	open: "bg-primary",
	waiting: "bg-status-waiting",
	resolved: "bg-primary-hot",
};

export function StatusDot({ status }: { status: TicketStatus }) {
	return (
		<span className={`size-2.5 rounded-full ${statusClassName[status]}`} />
	);
}
