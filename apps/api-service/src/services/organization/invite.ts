import type {
	CreateOrganizationInviteRequest,
	GetOrganizationsInvitesData,
} from "@repo/dtos";
import { invitePublicSelect, type PublicInvite } from "@/db/public-selects.js";
import type { Prisma, Role } from "@/generated/prisma/client.js";
import { logger } from "@/helpers/pino-logger.js";
import prisma from "@/helpers/prisma-client.js";
import type { Actor } from "@/middleware/requireMember.js";
import { sendEmail } from "@/services/emailSender/brevo.js";
import { buildInviteEmail } from "@/services/emailSender/templates/inviteEmail.js";
import { apiError } from "@/utils/apiError.js";

const INVITE_TTL_DAYS = 7;
const SIGN_IN_PATH = "/auth/sign-in";

const INVITABLE_ROLES: ReadonlySet<Role> = new Set([
	"ADMIN",
	"SPECIALIST",
	"REQUESTER",
]);

const INVITE_NOT_RESENDABLE = {
	status: 409,
	code: "INVITE_NOT_RESENDABLE",
	message: "Only a pending invite that has not expired can be resent",
};

const inviteEmailSelect = {
	...invitePublicSelect,
	organization: { select: { name: true } },
	invitedBy: { select: { name: true } },
} satisfies Prisma.InviteSelect;

type InviteForEmail = Prisma.InviteGetPayload<{
	select: typeof inviteEmailSelect;
}>;

function inviteExpiryFromNow() {
	const expiresAt = new Date();
	expiresAt.setDate(expiresAt.getDate() + INVITE_TTL_DAYS);
	return expiresAt;
}

async function sendInviteEmail(invite: InviteForEmail): Promise<PublicInvite> {
	const signInUrl = new URL(
		SIGN_IN_PATH,
		process.env.WEB_APP_URL ?? "http://localhost:3000",
	).toString();

	let outcome: Pick<Prisma.InviteUpdateInput, "emailStatus" | "emailMessageId">;
	try {
		const { messageId } = await sendEmail(
			buildInviteEmail({
				email: invite.email,
				role: invite.role,
				expiresAt: invite.expiresAt,
				organizationName: invite.organization.name,
				inviterName: invite.invitedBy?.name ?? null,
				signInUrl,
			}),
		);
		outcome = { emailStatus: "SENT", emailMessageId: messageId };
	} catch (error) {
		logger.error(
			{ err: error, inviteId: invite.id },
			"Failed to send invite email",
		);
		outcome = { emailStatus: "FAILED", emailMessageId: null };
	}

	return prisma.invite.update({
		where: { id: invite.id },
		data: outcome,
		select: invitePublicSelect,
	});
}

async function createOrganizationInvite(
	actor: Actor,
	input: CreateOrganizationInviteRequest,
): Promise<PublicInvite> {
	const email = input.email.toLowerCase();

	if (!INVITABLE_ROLES.has(input.role)) {
		throw apiError({
			status: 403,
			code: "ROLE_NOT_INVITABLE",
			message: `The ${input.role} role cannot be granted by invite`,
		});
	}

	const existingInvite = await prisma.invite.findFirst({
		where: {
			organizationId: actor.organizationId,
			email: { equals: email, mode: "insensitive" },
			status: "PENDING",
			expiresAt: { gt: new Date() },
		},
	});

	if (existingInvite) {
		throw apiError(
			409,
			"A pending invite already exists for this email in this organization",
		);
	}

	const invite = await prisma.invite.create({
		data: {
			organizationId: actor.organizationId,
			email,
			role: input.role,
			invitedByUserId: actor.userId,
			expiresAt: inviteExpiryFromNow(),
		},
		select: inviteEmailSelect,
	});

	return sendInviteEmail(invite);
}

async function resendOrganizationInvite(
	actor: Actor,
	inviteId: string,
): Promise<PublicInvite> {
	const { count } = await prisma.invite.updateMany({
		where: {
			id: inviteId,
			organizationId: actor.organizationId,
			status: "PENDING",
			expiresAt: { gt: new Date() },
		},
		data: {
			expiresAt: inviteExpiryFromNow(),
			emailStatus: "PENDING",
			emailMessageId: null,
		},
	});

	if (count === 0) {
		const exists = await prisma.invite.count({
			where: { id: inviteId, organizationId: actor.organizationId },
		});
		throw exists
			? apiError(INVITE_NOT_RESENDABLE)
			: apiError(404, "Invite not found");
	}

	const invite = await prisma.invite.findUniqueOrThrow({
		where: { id: inviteId },
		select: inviteEmailSelect,
	});
	return sendInviteEmail(invite);
}

async function listOrganizationInvites(
	actor: Actor,
	query: GetOrganizationsInvitesData["query"] = {},
): Promise<PublicInvite[]> {
	return prisma.invite.findMany({
		where: {
			organizationId: actor.organizationId,
			...(query?.status ? { status: query.status } : {}),
			...(query?.emailStatus ? { emailStatus: query.emailStatus } : {}),
		},
		orderBy: { createdAt: "desc" },
		select: invitePublicSelect,
	});
}

async function revokeOrganizationInvite(
	actor: Actor,
	inviteId: string,
): Promise<void> {
	const invite = await prisma.invite.findFirst({
		where: {
			id: inviteId,
			organizationId: actor.organizationId,
		},
	});

	if (!invite) {
		throw apiError(404, "Invite not found");
	}

	if (invite.status === "ACCEPTED") {
		throw apiError(409, "Invite already accepted, cannot revoke");
	}

	if (invite.status === "REVOKED") {
		return;
	}

	const { count } = await prisma.invite.updateMany({
		where: { id: inviteId, status: "PENDING" },
		data: { status: "REVOKED" },
	});
	if (count === 0) {
		throw apiError(409, "Invite already accepted, cannot revoke");
	}
}

export {
	createOrganizationInvite,
	listOrganizationInvites,
	resendOrganizationInvite,
	revokeOrganizationInvite,
};
