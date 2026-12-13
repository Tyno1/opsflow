import type { Invite } from "@repo/dtos";
import { MHeading } from "@repo/ui/components/atoms";
import { CopyButton } from "@/components/CopyButton";
import { buildInviteMessage } from "@/lib/invites/invite-message";
import { ROLE_LABELS } from "@/lib/rbac/role-labels";
import { InviteDialog } from "./InviteDialog";
import { RevokeInviteButton } from "./RevokeInviteButton";

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const relativeTime = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

function describeExpiry(expiresAt: string, now: number) {
	const remaining = Date.parse(expiresAt) - now;
	if (remaining < DAY_MS) {
		return `Expires ${relativeTime.format(Math.ceil(remaining / HOUR_MS), "hour")}`;
	}
	return `Expires ${relativeTime.format(Math.round(remaining / DAY_MS), "day")}`;
}

type PendingInvitesProps = {
	invites: Invite[];
	organizationName: string;
	now: number;
};

export function PendingInvites({
	invites,
	organizationName,
	now,
}: PendingInvitesProps) {
	return (
		<section aria-labelledby="pending-invites-heading" className="grid gap-4">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<MHeading id="pending-invites-heading" as="h2" size="h5">
					Pending invites ({invites.length})
				</MHeading>
				<InviteDialog />
			</div>

			{invites.length === 0 ? (
				<p className="m-0 rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
					No pending invites. Invite teammates to give them access to your
					organization.
				</p>
			) : (
				<ul className="m-0 grid list-none divide-y divide-border rounded-lg border border-border p-0">
					{invites.map((invite) => (
						<li
							key={invite.id}
							className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4"
						>
							<div className="grid min-w-0 flex-1 gap-0.5">
								<span className="truncate text-sm font-medium">
									{invite.email}
								</span>
								<span className="text-xs text-muted-foreground">
									{ROLE_LABELS[invite.role]} ·{" "}
									{describeExpiry(invite.expiresAt, now)}
								</span>
							</div>
							<div className="flex flex-wrap items-center gap-2">
								<CopyButton
									size="sm"
									label="Copy message"
									text={buildInviteMessage(invite, organizationName)}
								/>
								<RevokeInviteButton inviteId={invite.id} email={invite.email} />
							</div>
						</li>
					))}
				</ul>
			)}
		</section>
	);
}
