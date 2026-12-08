import type { Invite, Organization, User } from "@repo/dtos";
import type { Prisma } from "@/generated/prisma/client.js";

// The columns sent in API responses. Query with these whenever a row goes into
// a response: it fetches less data, and since responses are not re-checked in
// production, it is what keeps database-only columns from leaking.
//
// No helper code: each select is checked at compile time against both sides.
// `satisfies Record<keyof User, true>` fails if a contract field is missing or
// an extra one is added; `satisfies Prisma.UserSelect` fails if a key is not a
// database column.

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
	subdomain: true,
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
