"use client";

import { MButton, MInput } from "@repo/ui/components/atoms";
import { useActionState } from "react";
import {
	type CreateInviteState,
	createInviteServerAction,
} from "@/app/actions/createInviteAction";
import { INVITABLE_ROLES } from "@/app/actions/validations/createInvite";
import { CopyButton } from "@/components/CopyButton";
import { ROLE_LABELS } from "@/lib/rbac/role-labels";

const ROLE_DESCRIPTIONS: Record<(typeof INVITABLE_ROLES)[number], string> = {
	ADMIN: "Manages members, departments and settings.",
	SPECIALIST: "Works on tickets in their departments.",
	REQUESTER: "Raises requests and follows their progress.",
};

const initialState: CreateInviteState = {
	values: { email: "", role: "REQUESTER" },
};

type InviteFormProps = {
	onDone: () => void;
};

export function InviteForm({ onDone }: InviteFormProps) {
	const [state, formAction, pending] = useActionState(
		createInviteServerAction,
		initialState,
	);

	if (state.created) {
		return (
			<div className="grid gap-4">
				{state.created.emailStatus === "SENT" ? (
					<p className="m-0 text-sm">
						We've emailed an invite to{" "}
						<span className="font-medium">{state.created.email}</span>. If it
						doesn't arrive, send them this message yourself:
					</p>
				) : (
					<p role="alert" className="m-0 text-sm">
						The invite for{" "}
						<span className="font-medium">{state.created.email}</span> is saved,
						but we couldn't email it. Send them this message yourself, or use
						Resend on the invite later:
					</p>
				)}
				<pre className="m-0 whitespace-pre-wrap rounded-lg bg-muted p-3 font-sans text-sm">
					{state.created.message}
				</pre>
				<div className="flex justify-end gap-2">
					<CopyButton text={state.created.message} label="Copy message" />
					<MButton onClick={onDone}>Done</MButton>
				</div>
			</div>
		);
	}

	const roleErrorId = state.fieldErrors?.role ? "invite-role-error" : undefined;

	return (
		<form action={formAction} noValidate className="grid gap-4">
			{state.formError ? (
				<p role="alert" className="m-0 text-sm text-destructive">
					{state.formError}
				</p>
			) : null}
			<MInput
				label="Email"
				name="email"
				type="email"
				required
				autoComplete="off"
				placeholder="name@company.com"
				defaultValue={state.values.email}
				error={state.fieldErrors?.email}
			/>
			<fieldset
				className="m-0 grid gap-2 border-0 p-0"
				aria-describedby={roleErrorId}
			>
				<legend className="mb-1.5 p-0 text-sm font-medium">Role</legend>
				{INVITABLE_ROLES.map((role) => (
					<label
						key={role}
						className="flex cursor-pointer gap-3 rounded-lg border border-border p-3 has-checked:border-primary has-checked:bg-primary/5"
					>
						<input
							type="radio"
							name="role"
							value={role}
							defaultChecked={state.values.role === role}
							className="mt-0.5 accent-primary"
						/>
						<span className="grid gap-0.5">
							<span className="text-sm font-medium">{ROLE_LABELS[role]}</span>
							<span className="text-xs text-muted-foreground">
								{ROLE_DESCRIPTIONS[role]}
							</span>
						</span>
					</label>
				))}
				{state.fieldErrors?.role ? (
					<p id={roleErrorId} className="m-0 text-xs text-destructive">
						{state.fieldErrors.role}
					</p>
				) : null}
			</fieldset>
			<div className="flex justify-end">
				<MButton type="submit" loading={pending}>
					Create invite
				</MButton>
			</div>
		</form>
	);
}
