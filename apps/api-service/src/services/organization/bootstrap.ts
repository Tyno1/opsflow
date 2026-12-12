import { randomUUID } from "node:crypto";
import type { CreateOrganizationBootstrapRequest } from "@repo/dtos";
import { byEntraIdentity } from "@/db/identity.js";
import {
	organizationPublicSelect,
	userPublicSelect,
} from "@/db/public-selects.js";
import { Prisma } from "@/generated/prisma/client.js";
import prisma from "@/helpers/prisma-client.js";
import {
	type AuthSessionResult,
	buildAuthSessionResult,
} from "@/services/auth/provision.js";
import type { EntraIdClaims } from "@/services/auth/session.js";
import { apiError } from "@/utils/apiError.js";

const FREE_EMAIL_DOMAINS = new Set([
	"gmail.com",
	"googlemail.com",
	"outlook.com",
	"hotmail.com",
	"live.com",
	"yahoo.com",
	"icloud.com",
	"me.com",
	"protonmail.com",
	"proton.me",
	"aol.com",
	"gmx.com",
	"mail.com",
]);

function emailDomain(email: string): string {
	const domain = email.split("@")[1]?.toLowerCase();
	if (!domain) {
		throw apiError(400, "Invalid email address");
	}
	return domain;
}

function isFreeEmailDomain(domain: string): boolean {
	return FREE_EMAIL_DOMAINS.has(domain);
}

const HANDLE_TAKEN = {
	status: 409,
	code: "HANDLE_TAKEN",
	message: "Handle already taken",
};

const DOMAIN_CLAIMED = {
	status: 409,
	code: "DOMAIN_CLAIMED",
	message: "This email domain is verified by another organization",
};

async function isHandleTaken(handle: string): Promise<boolean> {
	return (await prisma.organization.count({ where: { handle } })) > 0;
}

async function isDomainVerifiedElsewhere(domain: string): Promise<boolean> {
	return (
		(await prisma.organizationDomain.count({
			where: { domain, verified: true },
		})) > 0
	);
}

async function completeOrganizationBootstrap(
	claims: EntraIdClaims,
	input: CreateOrganizationBootstrapRequest,
): Promise<AuthSessionResult> {
	const user = await prisma.user.findUnique({
		where: byEntraIdentity(claims.oid),
	});

	if (user?.status !== "PENDING_ONBOARDING") {
		throw apiError(403, "No PENDING_ONBOARDING user exists for this identity");
	}

	if (await isHandleTaken(input.handle)) {
		throw apiError(HANDLE_TAKEN);
	}

	const domain = emailDomain(user.email);
	const shouldRegisterDomain = !isFreeEmailDomain(domain);
	if (shouldRegisterDomain && (await isDomainVerifiedElsewhere(domain))) {
		throw apiError(DOMAIN_CLAIMED);
	}

	try {
		const result = await prisma.$transaction(async (tx) => {
			const organization = await tx.organization.create({
				data: {
					name: input.name,
					handle: input.handle,
					supportEmail: user.email,
				},
				select: organizationPublicSelect,
			});

			if (shouldRegisterDomain) {
				await tx.organizationDomain.create({
					data: {
						organizationId: organization.id,
						domain,
						verified: false,
						verificationToken: randomUUID(),
					},
				});
			}

			const updatedUser = await tx.user.update({
				where: { id: user.id },
				data: {
					organizationId: organization.id,
					role: "OWNER",
					status: "ACTIVE",
				},
				select: userPublicSelect,
			});

			return { user: updatedUser, organization };
		});

		return buildAuthSessionResult(201, result.user, result.organization);
	} catch (error) {
		if (
			error instanceof Prisma.PrismaClientKnownRequestError &&
			error.code === "P2002"
		) {
			throw apiError(HANDLE_TAKEN);
		}

		throw error;
	}
}

export { completeOrganizationBootstrap };
