"use client";

import { MButton } from "@repo/ui/components/atoms";
import { MDialog } from "@repo/ui/components/molecules";
import { UserPlus } from "lucide-react";
import { useState } from "react";
import { InviteForm } from "./InviteForm";

export function InviteDialog() {
	const [open, setOpen] = useState(false);

	return (
		<MDialog
			open={open}
			onOpenChange={setOpen}
			trigger={<MButton startIcon={<UserPlus />}>Invite teammate</MButton>}
			title="Invite a teammate"
			description="They join with this role the first time they sign in with this email."
			contentClassName="sm:max-w-md"
		>
			<InviteForm onDone={() => setOpen(false)} />
		</MDialog>
	);
}
