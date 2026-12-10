import { createRemoteJWKSet, type JWTPayload, jwtVerify } from "jose";
import { apiError } from "@/utils/apiError.js";
import { requireEnv } from "@/utils/requireEnv.js";

const ciamTenantId = requireEnv("AUTH_CIAM_TENANT_ID");
const issuer = `https://${ciamTenantId}.ciamlogin.com/${ciamTenantId}/v2.0`;
const audience = requireEnv("AUTH_API_AUDIENCE")
	.split(",")
	.map((value) => value.trim())
	.filter(Boolean);
/**
 * The web app and the API share one app registration, so ID tokens carry the
 * same audience as access tokens. Only access tokens have this scope.
 */
const REQUIRED_SCOPE = "access";
const jwks = createRemoteJWKSet(
	new URL(
		`https://${ciamTenantId}.ciamlogin.com/${ciamTenantId}/discovery/v2.0/keys`,
	),
);

type EntraIdClaims = {
	email: string;
	oid: string;
	name: string;
};

function parseEntraIdClaims(payload: JWTPayload): EntraIdClaims {
	const oid = payload.oid ?? payload.sub;
	if (typeof oid !== "string" || oid.length === 0) {
		throw apiError(401, "Token missing required claim: oid/sub");
	}

	const email =
		typeof payload.email === "string"
			? payload.email
			: typeof payload.preferred_username === "string"
				? payload.preferred_username
				: undefined;
	if (!email) {
		throw apiError(401, "Token missing required claim: email");
	}

	const name =
		typeof payload.name === "string" && payload.name.length > 0
			? payload.name
			: email;

	return { email: email.toLowerCase(), oid, name };
}

async function verifyEntraIdToken(token: string): Promise<JWTPayload> {
	const { payload } = await jwtVerify(token, jwks, { issuer, audience });
	const scopes = typeof payload.scp === "string" ? payload.scp.split(" ") : [];
	if (!scopes.includes(REQUIRED_SCOPE)) {
		throw apiError(401, `Token is missing the "${REQUIRED_SCOPE}" scope`);
	}
	return payload;
}

async function verifyBearerToken(token: string): Promise<EntraIdClaims> {
	return parseEntraIdClaims(await verifyEntraIdToken(token));
}

export { type EntraIdClaims, verifyBearerToken };
