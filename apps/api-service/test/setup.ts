import { afterAll, beforeEach, vi } from "vitest";
import prisma from "@/helpers/prisma-client.js";
import { apiError } from "@/utils/apiError.js";

// Real Entra ID tokens can't be issued in tests. The bearer token is instead
// the base64url-encoded claims (see `bearer()` in helpers.ts); everything after
// token verification is the real code.
vi.mock("@/services/auth/session.js", () => ({
	verifyBearerToken: async (token: string) => {
		try {
			return JSON.parse(Buffer.from(token, "base64url").toString("utf8"));
		} catch {
			throw apiError(401, "Invalid or expired token");
		}
	},
}));

// Emails are never sent from tests; tests that care assert on this mock.
vi.mock("@/services/emailSender/brevo.js", () => ({ sendEmail: vi.fn() }));

beforeEach(async () => {
	const tables = await prisma.$queryRaw<{ tablename: string }[]>`
		SELECT tablename FROM pg_tables
		WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
	const list = tables.map(({ tablename }) => `"${tablename}"`).join(", ");
	await prisma.$executeRawUnsafe(`TRUNCATE ${list} RESTART IDENTITY CASCADE`);
});

afterAll(async () => {
	await prisma.$disconnect();
});
