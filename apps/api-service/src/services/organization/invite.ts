import type {
	CreateOrganizationInviteRequest,
	GetOrganizationsInvitesData,
} from "@repo/dtos";
import { invitePublicSelect, type PublicInvite } from "@/db/public-selects.js";
import type { Role } from "@/generated/prisma/client.js";
import prisma from "@/helpers/prisma-client.js";
import type { EntraIdClaims } from "@/services/auth/session.js";
import { apiError } from "@/utils/apiError.js";

const INVITE_TTL_DAYS = 7;

/**
 * Roles an OWNER or ADMIN may hand out by invite. OWNER is deliberately absent:
 * ownership must be transferred explicitly, never granted through an invite,
 * otherwise an ADMIN could invite an account they control as OWNER.
 */
const INVITABLE_ROLES: ReadonlySet<Role> = new Set([
	"ADMIN",
	"AGENT",
	"REQUESTER",
	"VENDOR",
]);

async function requireInviteAdmin(claims: EntraIdClaims) {
	const actor = await prisma.user.findUnique({
		where: {
			identityProvider_externalId: {
				identityProvider: "ENTRA_ID",
				externalId: claims.oid,
			},
		},
	});

	const organizationId = actor?.organizationId;
	const role = actor?.role;

	if (actor?.status !== "ACTIVE" || !organizationId || !role) {
		throw apiError(403, "Insufficient permissions");
	}

	if (role !== "OWNER" && role !== "ADMIN") {
		throw apiError(403, "Insufficient permissions");
	}

	return { id: actor.id, organizationId, role };
}

async function createOrganizationInvite(
	claims: EntraIdClaims,
	input: CreateOrganizationInviteRequest,
): Promise<PublicInvite> {
	const actor = await requireInviteAdmin(claims);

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
			email: input.email,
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
			email: input.email,
			role: input.role,
			invitedByUserId: actor.id,
			expiresAt,
		},
		select: invitePublicSelect,
	});
}

async function listOrganizationInvites(
	claims: EntraIdClaims,
	query: GetOrganizationsInvitesData["query"] = {},
): Promise<PublicInvite[]> {
	const actor = await requireInviteAdmin(claims);

	return prisma.invite.findMany({
		where: {
			organizationId: actor.organizationId,
			...(query?.status ? { status: query.status } : {}),
		},
		orderBy: { createdAt: "desc" },
		select: invitePublicSelect,
	});
}

async function deleteOrganizationInvite(
	claims: EntraIdClaims,
	inviteId: string,
): Promise<void> {
	const actor = await requireInviteAdmin(claims);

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

	await prisma.invite.update({
		where: { id: inviteId },
		data: { status: "REVOKED" },
	});
}

export {
	createOrganizationInvite,
	deleteOrganizationInvite,
	listOrganizationInvites,
};
