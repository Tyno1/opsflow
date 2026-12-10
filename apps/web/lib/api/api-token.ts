
const ciamTenantId = process.env.AUTH_CIAM_TENANT_ID ?? "";
const tokenEndpoint = `https://${ciamTenantId}.ciamlogin.com/${ciamTenantId}/oauth2/v2.0/token`;

const apiScope = process.env.AUTH_API_SCOPE?.trim() ?? "";

export const requestedScopes = [
	"openid",
	"profile",
	"email",
	"offline_access",
	apiScope,
].join(" ");

const REFRESH_BEFORE_EXPIRY_SECONDS = 60;

export type ApiTokenSet = {
	apiToken: string;
	/** Unix seconds, read from the token's own `exp` claim. */
	expiresAt: number;
	refreshToken?: string;
};

type EntraTokens = {
	id_token?: string;
	access_token?: string;
	refresh_token?: string;
};

function readExpiry(jwt: string): number {
	const payload = jwt.split(".")[1];
	if (!payload) throw new Error("Token is not a JWT");
	const { exp } = JSON.parse(Buffer.from(payload, "base64url").toString()) as {
		exp?: unknown;
	};
	if (typeof exp !== "number") throw new Error("Token has no exp claim");
	return exp;
}

export function pickApiToken(
	tokens: EntraTokens,
	previousRefreshToken?: string,
): ApiTokenSet {
	if (!apiScope) throw new Error("AUTH_API_SCOPE is not set");
	const apiToken = tokens.access_token;
	if (!apiToken) {
		throw new Error("Entra returned no access token for AUTH_API_SCOPE");
	}
	return {
		apiToken,
		expiresAt: readExpiry(apiToken),
		refreshToken: tokens.refresh_token ?? previousRefreshToken,
	};
}

export function needsRefresh(expiresAt: number | undefined): boolean {
	if (!expiresAt) return true;
	return Date.now() / 1000 >= expiresAt - REFRESH_BEFORE_EXPIRY_SECONDS;
}

export class TokenRefreshError extends Error {
	constructor(
		readonly status: number,
		readonly code?: string,
	) {
		super(`Token refresh failed with ${status}${code ? ` (${code})` : ""}`);
		this.name = "TokenRefreshError";
	}
}

export async function refreshApiToken(
	refreshToken: string,
): Promise<ApiTokenSet> {
	const response = await fetch(tokenEndpoint, {
		method: "POST",
		headers: { "Content-Type": "application/x-www-form-urlencoded" },
		body: new URLSearchParams({
			grant_type: "refresh_token",
			client_id: process.env.AUTH_ENTRA_ID_CLIENT_ID ?? "",
			client_secret: process.env.AUTH_ENTRA_ID_CLIENT_SECRET ?? "",
			refresh_token: refreshToken,
			scope: requestedScopes,
		}),
		cache: "no-store",
	});

	if (!response.ok) {
		const body = (await response.json().catch(() => null)) as {
			error?: string;
		} | null;
		throw new TokenRefreshError(response.status, body?.error);
	}

	return pickApiToken((await response.json()) as EntraTokens, refreshToken);
}
