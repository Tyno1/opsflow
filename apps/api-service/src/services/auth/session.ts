import { createRemoteJWKSet, type JWTPayload, jwtVerify } from "jose";
import { apiError } from "@/utils/apiError.js";
import { requireEnv } from "@/utils/requireEnv.js";

const ciamTenantId = requireEnv("AUTH_CIAM_TENANT_ID");
const issuer = `https://${ciamTenantId}.ciamlogin.com/${ciamTenantId}/v2.0`;
const audience = requireEnv("AUTH_API_AUDIENCE")
	.split(",")
	.map((value) => value.trim())
	.filter(Boolean);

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
	const oid = payload.oid;
	if (typeof oid !== "string" || oid.length === 0) {
		throw apiError(401, "Token missing required claim: oid");
	}

	const email = payload.email;
	if (typeof email !== "string" || email.length === 0) {
		throw apiError(401, "Token missing required claim: email");
	}

	const name =
		typeof payload.name === "string" && payload.name.trim().length > 0
			? payload.name.trim()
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
