import type { Role } from "@/generated/prisma/client.js";
import type { EmailMessage } from "../brevo.js";

const ROLE_LABELS: Record<Role, string> = {
	OWNER: "Owner",
	ADMIN: "Admin",
	SPECIALIST: "Specialist",
	REQUESTER: "Requester",
};

const expiryDateFormat = new Intl.DateTimeFormat("en-GB", {
	dateStyle: "long",
	timeZone: "UTC",
});

const HTML_ESCAPES: Record<string, string> = {
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
	'"': "&quot;",
	"'": "&#39;",
};

function escapeHtml(value: string) {
	return value.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char] ?? char);
}

export type InviteEmailDetails = {
	email: string;
	role: Role;
	expiresAt: Date;
	organizationName: string;
	inviterName: string | null;
	signInUrl: string;
};

export function buildInviteEmail(details: InviteEmailDetails): EmailMessage {
	const role = ROLE_LABELS[details.role];
	const expiresOn = expiryDateFormat.format(details.expiresAt);
	const invitedBy = details.inviterName
		? `${details.inviterName} has invited you`
		: "You've been invited";
	const intro = `${invitedBy} to join ${details.organizationName} on Opsflow as ${role}.`;
	const howToJoin = `Sign in or create your account using ${details.email}.`;
	const expiry = `This invite expires on ${expiresOn}.`;

	return {
		to: { email: details.email },
		subject: `Join ${details.organizationName} on Opsflow`,
		text: [intro, "", howToJoin, details.signInUrl, "", expiry].join("\n"),
		html: [
			`<p>${escapeHtml(intro)}</p>`,
			`<p>${escapeHtml(howToJoin)}</p>`,
			`<p><a href="${escapeHtml(details.signInUrl)}">Accept the invite</a></p>`,
			`<p>${escapeHtml(expiry)}</p>`,
		].join("\n"),
	};
}
