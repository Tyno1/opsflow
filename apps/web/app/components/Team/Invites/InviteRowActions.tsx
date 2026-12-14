"use client";

import { MButton } from "@repo/ui/components/atoms";
import { cn } from "@repo/ui/lib/utils";
import { useState, useTransition } from "react";
import { resendInviteServerAction } from "@/app/actions/resendInviteAction";
import { revokeInviteServerAction } from "@/app/actions/revokeInviteAction";

type Feedback = { tone: "success" | "error"; text: string };

type InviteRowActionsProps = {
	inviteId: string;
	email: string;
};

export function InviteRowActions({ inviteId, email }: InviteRowActionsProps) {
	const [resending, startResend] = useTransition();
	const [revoking, startRevoke] = useTransition();
	const [feedback, setFeedback] = useState<Feedback>();

	function resendInvite() {
		startResend(async () => {
			const result = await resendInviteServerAction(inviteId);
			if (result.error) {
				setFeedback({ tone: "error", text: result.error });
			} else if (result.emailStatus === "SENT") {
				setFeedback({ tone: "success", text: "Invite emailed again." });
			} else {
				setFeedback({
					tone: "error",
					text: "We couldn't send the email. Copy the message instead.",
				});
			}
		});
	}

	function revokeInvite() {
		startRevoke(async () => {
			const result = await revokeInviteServerAction(inviteId);
			setFeedback(
				result.error ? { tone: "error", text: result.error } : undefined,
			);
		});
	}

	return (
		<>
			<MButton
				size="sm"
				variant="outline"
				loading={resending}
				disabled={revoking}
				onClick={resendInvite}
				aria-label={`Resend invite to ${email}`}
			>
				Resend
			</MButton>
			<MButton
				size="sm"
				variant="destructive"
				loading={revoking}
				disabled={resending}
				onClick={revokeInvite}
				aria-label={`Revoke invite for ${email}`}
			>
				Revoke
			</MButton>
			<p
				aria-live="polite"
				className={cn(
					"m-0 w-full text-xs empty:hidden sm:text-right",
					feedback?.tone === "error"
						? "text-destructive"
						: "text-muted-foreground",
				)}
			>
				{feedback?.text}
			</p>
		</>
	);
}
