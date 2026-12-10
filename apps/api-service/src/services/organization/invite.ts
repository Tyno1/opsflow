import type {
	CreateOrganizationInviteRequest,
	GetOrganizationsInvitesData,
} from "@repo/dtos";
import { invitePublicSelect, type PublicInvite } from "@/db/public-selects.js";
import type { Role } from "@/generated/prisma/client.js";
import prisma from "@/helpers/prisma-client.js";
import type { Actor } from "@/middleware/requireMember.js";
import { apiError } from "@/utils/apiError.js";

const INVITE_TTL_DAYS = 7;

const INVITABLE_ROLES: ReadonlySet<Role> = new Set([
	"ADMIN",
	"SPECIALIST",
	"REQUESTER",
]);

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

	const expiresAt = new Date();
	expiresAt.setDate(expiresAt.getDate() + INVITE_TTL_DAYS);

	return prisma.invite.create({
		data: {
			organizationId: actor.organizationId,
			email,
			role: input.role,
			invitedByUserId: actor.userId,
			expiresAt,
		},
		select: invitePublicSelect,
	});
}

async function listOrganizationInvites(
	actor: Actor,
	query: GetOrganizationsInvitesData["query"] = {},
): Promise<PublicInvite[]> {
	return prisma.invite.findMany({
		where: {
			organizationId: actor.organizationId,
			...(query?.status ? { status: query.status } : {}),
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
	revokeOrganizationInvite,
};
