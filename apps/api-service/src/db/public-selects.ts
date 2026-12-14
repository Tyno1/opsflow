import type { Invite, Organization, User } from "@repo/dtos";
import type { Prisma } from "@/generated/prisma/client.js";

export const userPublicSelect = {
	id: true,
	identityProvider: true,
	externalId: true,
	organizationId: true,
	name: true,
	email: true,
	role: true,
	status: true,
	createdAt: true,
} satisfies Record<keyof User, true> satisfies Prisma.UserSelect;

export const organizationPublicSelect = {
	id: true,
	name: true,
	handle: true,
	supportEmail: true,
	createdAt: true,
	updatedAt: true,
} satisfies Record<
	keyof Organization,
	true
> satisfies Prisma.OrganizationSelect;

export const invitePublicSelect = {
	id: true,
	organizationId: true,
	email: true,
	role: true,
	status: true,
	invitedByUserId: true,
	expiresAt: true,
	createdAt: true,
	acceptedAt: true,
	emailStatus: true,
} satisfies Record<keyof Invite, true> satisfies Prisma.InviteSelect;

export type PublicUser = Prisma.UserGetPayload<{
	select: typeof userPublicSelect;
}>;
export type PublicOrganization = Prisma.OrganizationGetPayload<{
	select: typeof organizationPublicSelect;
}>;
export type PublicInvite = Prisma.InviteGetPayload<{
	select: typeof invitePublicSelect;
}>;
