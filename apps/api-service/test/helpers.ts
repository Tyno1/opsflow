import { randomUUID } from "node:crypto";
import supertest from "supertest";
import { app } from "@/app.js";
import type { Role, UserStatus } from "@/generated/prisma/client.js";
import prisma from "@/helpers/prisma-client.js";

export const api = supertest(app);

export type TestIdentity = { oid: string; email: string; name: string };

export function identity(email: string): TestIdentity {
	return { oid: randomUUID(), email, name: email.split("@")[0] ?? email };
}

/** Authorization header for an identity (decoded by the mock in setup.ts). */
export function bearer(who: TestIdentity): string {
	return `Bearer ${Buffer.from(JSON.stringify(who)).toString("base64url")}`;
}

export async function createOrganization(handle: string) {
	return prisma.organization.create({
		data: { name: handle, handle, supportEmail: `it@${handle}.com` },
	});
}

export async function createMember(
	organizationId: string | null,
	email: string,
	role: Role | null,
	status: UserStatus = "ACTIVE",
) {
	const who = identity(email);
	await prisma.user.create({
		data: {
			identityProvider: "ENTRA_ID",
			externalId: who.oid,
			email,
			name: who.name,
			organizationId,
			role,
			status,
		},
	});
	return who;
}

export async function createInvite(
	organizationId: string,
	email: string,
	role: Role,
	expiresInDays = 7,
) {
	return prisma.invite.create({
		data: {
			organizationId,
			email,
			role,
			expiresAt: new Date(Date.now() + expiresInDays * 86_400_000),
		},
	});
}
