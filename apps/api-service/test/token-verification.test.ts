import {
	createLocalJWKSet,
	errors,
	exportJWK,
	generateKeyPair,
	type JWTPayload,
	type JWTVerifyGetKey,
	SignJWT,
} from "jose";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/utils/apiError.js";

// setup.ts replaces session.ts for the HTTP tests. This file loads the real
// module and only swaps Entra's published keys for a key made here, so every
// other check (issuer, audience, expiry, scope, claims) runs for real.
const TENANT = "test-tenant";
const ISSUER = `https://${TENANT}.ciamlogin.com/${TENANT}/v2.0`;
const AUDIENCE = "api-client-id";
const APP_ID_URI = "api://api-client-id";

const jwks = vi.hoisted(() => ({ getKey: undefined as unknown }));

vi.mock("jose", async (importOriginal) => {
	const jose = await importOriginal<typeof import("jose")>();
	return {
		...jose,
		createRemoteJWKSet: () =>
			((...args: Parameters<JWTVerifyGetKey>) =>
				(jwks.getKey as JWTVerifyGetKey)(...args)) as JWTVerifyGetKey,
	};
});

type SessionModule = typeof import("@/services/auth/session.js");
let verifyBearerToken: SessionModule["verifyBearerToken"];
let signingKey: CryptoKey;
let otherKey: CryptoKey;

beforeAll(async () => {
	const pair = await generateKeyPair("RS256");
	signingKey = pair.privateKey;
	otherKey = (await generateKeyPair("RS256")).privateKey;
	const publicJwk = { ...(await exportJWK(pair.publicKey)), kid: "k1" };
	jwks.getKey = createLocalJWKSet({ keys: [publicJwk] });

	vi.stubEnv("AUTH_CIAM_TENANT_ID", TENANT);
	vi.stubEnv("AUTH_API_AUDIENCE", `${AUDIENCE}, ${APP_ID_URI}`);
	({ verifyBearerToken } = await vi.importActual<SessionModule>(
		"@/services/auth/session.js",
	));
});

const accessTokenClaims = {
	oid: "00000000-0000-0000-0000-000000000001",
	email: "Ada@Example.com",
	name: "Ada",
	scp: "access",
};

function sign(
	claims: JWTPayload,
	{
		issuer = ISSUER,
		audience = AUDIENCE,
		expiresIn = "5m",
		key = signingKey,
	}: {
		issuer?: string;
		audience?: string;
		expiresIn?: string | number;
		key?: CryptoKey;
	} = {},
) {
	return new SignJWT(claims)
		.setProtectedHeader({ alg: "RS256", kid: "k1" })
		.setIssuer(issuer)
		.setAudience(audience)
		.setIssuedAt()
		.setExpirationTime(expiresIn)
		.sign(key);
}

/** Expects a 401 from the claim checks, with a message matching `reason`. */
async function expectRejected(token: Promise<string>, reason: RegExp) {
	const error = await verifyBearerToken(await token).catch((e: unknown) => e);
	expect(error).toBeInstanceOf(ApiError);
	expect(error).toMatchObject({
		status: 401,
		message: expect.stringMatching(reason),
	});
}

describe("verifyBearerToken", () => {
	it("accepts an access token for the API and returns its claims", async () => {
		await expect(
			verifyBearerToken(await sign(accessTokenClaims)),
		).resolves.toEqual({
			oid: accessTokenClaims.oid,
			email: "ada@example.com",
			name: "Ada",
		});
	});

	it("accepts every audience listed in AUTH_API_AUDIENCE", async () => {
		const token = await sign(accessTokenClaims, { audience: APP_ID_URI });
		await expect(verifyBearerToken(token)).resolves.toMatchObject({
			oid: accessTokenClaims.oid,
		});
	});

	it("uses the email, as written, as the name when the token has none", async () => {
		const { name: _, ...claims } = accessTokenClaims;
		await expect(verifyBearerToken(await sign(claims))).resolves.toMatchObject({
			name: "Ada@Example.com",
		});
	});

	describe("rejects", () => {
		it("an ID token (same audience, no access scope)", async () => {
			const { scp: _, ...idTokenClaims } = accessTokenClaims;
			await expectRejected(sign(idTokenClaims), /"access" scope/);
		});

		it("a token for a different scope", async () => {
			await expectRejected(
				sign({ ...accessTokenClaims, scp: "other" }),
				/"access" scope/,
			);
		});

		it("a token without oid, even if it has sub", async () => {
			const { oid: _, ...claims } = accessTokenClaims;
			await expectRejected(sign({ ...claims, sub: "per-app-subject" }), /oid/);
		});

		it("a token without email, even if it has preferred_username", async () => {
			const { email: _, ...claims } = accessTokenClaims;
			await expectRejected(
				sign({ ...claims, preferred_username: "ada@example.com" }),
				/email/,
			);
		});

		it.each([
			["another audience", { audience: "someone-else" }],
			["another issuer", { issuer: "https://evil.example/v2.0" }],
			["an expired token", { expiresIn: Math.floor(Date.now() / 1000) - 60 }],
		])("%s", async (_label, options) => {
			const token = await sign(accessTokenClaims, options);
			await expect(verifyBearerToken(token)).rejects.toBeInstanceOf(
				errors.JOSEError,
			);
		});

		it("a token signed with another key", async () => {
			const token = await sign(accessTokenClaims, { key: otherKey });
			await expect(verifyBearerToken(token)).rejects.toBeInstanceOf(
				errors.JOSEError,
			);
		});
	});
});
