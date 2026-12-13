import type { Invite } from "@repo/dtos";
import { ROLE_LABELS } from "@/lib/rbac/role-labels";
import { SIGN_IN_PATH } from "@/lib/rbac/route-access";

const expiryDateFormat = new Intl.DateTimeFormat("en-GB", {
	dateStyle: "long",
	timeZone: "UTC",
});

export function buildInviteMessage(
	invite: Pick<Invite, "email" | "role" | "expiresAt">,
	organizationName: string,
) {
	const signInUrl = new URL(
		SIGN_IN_PATH,
		process.env.AUTH_URL ?? "http://localhost:3000",
	);
	const expiresOn = expiryDateFormat.format(new Date(invite.expiresAt));

	return [
		`You've been invited to join ${organizationName} on Opsflow as ${ROLE_LABELS[invite.role]}.`,
		`Sign in or create your account at ${signInUrl} using ${invite.email}.`,
		`The invite expires on ${expiresOn}.`,
	].join("\n");
}
