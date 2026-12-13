"use client";

import { MButton } from "@repo/ui/components/atoms";
import { useState, useTransition } from "react";
import { revokeInviteServerAction } from "@/app/actions/revokeInviteAction";

type RevokeInviteButtonProps = {
	inviteId: string;
	email: string;
};

export function RevokeInviteButton({
	inviteId,
	email,
}: RevokeInviteButtonProps) {
	const [pending, startTransition] = useTransition();
	const [error, setError] = useState<string>();

	function revokeInvite() {
		startTransition(async () => {
			const result = await revokeInviteServerAction(inviteId);
			setError(result.error);
		});
	}

	return (
		<>
			<MButton
				size="sm"
				variant="destructive"
				loading={pending}
				onClick={revokeInvite}
				aria-label={`Revoke invite for ${email}`}
			>
				Revoke
			</MButton>
			{error ? (
				<p
					role="alert"
					className="m-0 w-full text-xs text-destructive sm:text-right"
				>
					{error}
				</p>
			) : null}
		</>
	);
}
