import {
	organizationPublicSelect,
	type PublicOrganization,
	type PublicUser,
	userPublicSelect,
} from "@/db/public-selects.js";
import type { Invite } from "@/generated/prisma/client.js";
import prisma from "@/helpers/prisma-client.js";
import { apiError } from "@/utils/apiError.js";
import type { EntraIdClaims } from "./session.js";

type AuthSessionResult = {
	statusCode: 200 | 201;
	user: PublicUser;
	organization: PublicOrganization | null;
	needsOnboarding: boolean;
};

type PendingInvite = Pick<Invite, "id" | "organizationId" | "role">;

function buildAuthSessionResult(
	statusCode: 200 | 201,
	user: PublicUser,
	organization: PublicOrganization | null,
): AuthSessionResult {
	const needsOnboarding = user.status === "PENDING_ONBOARDING";
	return {
		statusCode,
		user,
		organization: needsOnboarding ? null : organization,
		needsOnboarding,
	};
}

function identityWhere(oid: string) {
	return {
		identityProvider_externalId: {
			identityProvider: "ENTRA_ID" as const,
			externalId: oid,
		},
	};
}

async function loadOrganization(organizationId: string) {
	return prisma.organization.findUniqueOrThrow({
		where: { id: organizationId },
		select: organizationPublicSelect,
	});
}

async function findPendingInvite(email: string): Promise<PendingInvite | null> {
	return prisma.invite.findFirst({
		where: {
			email: { equals: email, mode: "insensitive" },
			status: "PENDING",
			expiresAt: { gt: new Date() },
		},
		orderBy: { createdAt: "desc" },
		select: { id: true, organizationId: true, role: true },
	});
}

async function acceptInvite(
	claims: EntraIdClaims,
	invite: PendingInvite,
	existingUserId: string | null,
): Promise<PublicUser> {
	return prisma.$transaction(async (tx) => {
		const { count } = await tx.invite.updateMany({
			where: { id: invite.id, status: "PENDING" },
			data: { status: "ACCEPTED", acceptedAt: new Date() },
		});
		if (count === 0) {
			throw apiError(409, "This invite has already been used");
		}

		const membership = {
			organizationId: invite.organizationId,
			role: invite.role,
			status: "ACTIVE" as const,
		};

		return existingUserId
			? tx.user.update({
					where: { id: existingUserId },
					data: membership,
					select: userPublicSelect,
				})
			: tx.user.create({
					data: {
						identityProvider: "ENTRA_ID",
						externalId: claims.oid,
						email: claims.email,
						name: claims.name,
						...membership,
					},
					select: userPublicSelect,
				});
	});
}

async function resolveExistingUser(
	claims: EntraIdClaims,
	user: PublicUser,
): Promise<AuthSessionResult> {
	if (user.status === "DEACTIVATED") {
		throw apiError({
			status: 403,
			code: "ACCOUNT_DEACTIVATED",
			message: "This account has been deactivated",
		});
	}

	if (user.status === "PENDING_ONBOARDING") {
		const invite = await findPendingInvite(claims.email);
		if (!invite) {
			return buildAuthSessionResult(200, user, null);
		}

		const member = await acceptInvite(claims, invite, user.id);
		return buildAuthSessionResult(
			200,
			member,
			await loadOrganization(invite.organizationId),
		);
	}

	if (!user.organizationId) {
		throw new Error(
			`User ${user.id} is ${user.status} but has no organization`,
		);
	}

	return buildAuthSessionResult(
		200,
		user,
		await loadOrganization(user.organizationId),
	);
}

async function provisionNewUser(
	claims: EntraIdClaims,
): Promise<AuthSessionResult> {
	const invite = await findPendingInvite(claims.email);
	if (invite) {
		const member = await acceptInvite(claims, invite, null);
		return buildAuthSessionResult(
			201,
			member,
			await loadOrganization(invite.organizationId),
		);
	}

	const user = await prisma.user.create({
		data: {
			identityProvider: "ENTRA_ID",
			externalId: claims.oid,
			email: claims.email,
			name: claims.name,
			role: null,
			organizationId: null,
			status: "PENDING_ONBOARDING",
		},
		select: userPublicSelect,
	});

	return buildAuthSessionResult(201, user, null);
}

async function provisionAuthSession(
	claims: EntraIdClaims,
): Promise<AuthSessionResult> {
	const existingUser = await prisma.user.findUnique({
		where: identityWhere(claims.oid),
		select: userPublicSelect,
	});
	if (existingUser) {
		return resolveExistingUser(claims, existingUser);
	}

	try {
		return await provisionNewUser(claims);
	} catch (error) {
		const created = await prisma.user.findUnique({
			where: identityWhere(claims.oid),
			select: userPublicSelect,
		});
		if (!created) throw error;
		return resolveExistingUser(claims, created);
	}
}

export { type AuthSessionResult, buildAuthSessionResult, provisionAuthSession };
