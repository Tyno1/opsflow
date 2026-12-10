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

export type TokenSet = {
	accessToken: string;
	expiresAt: number;
	refreshToken?: string;
};

type EntraTokens = {
	access_token?: string;
	refresh_token?: string;
	expires_in?: number | string;
	expires_at?: number;
};

const nowInSeconds = () => Math.floor(Date.now() / 1000);

export function pickAccessToken(
	tokens: EntraTokens,
	previousRefreshToken?: string,
): TokenSet {
	if (!apiScope) throw new Error("AUTH_API_SCOPE is not set");
	const accessToken = tokens.access_token;
	if (!accessToken) {
		throw new Error("Entra returned no access token for AUTH_API_SCOPE");
	}
	return {
		accessToken,
		expiresAt:
			tokens.expires_at ?? nowInSeconds() + Number(tokens.expires_in ?? 0),
		refreshToken: tokens.refresh_token ?? previousRefreshToken,
	};
}

export function needsRefresh(expiresAt: number | undefined): boolean {
	if (!expiresAt) return true;
	return nowInSeconds() >= expiresAt - REFRESH_BEFORE_EXPIRY_SECONDS;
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

export async function refreshAccessToken(
	refreshToken: string,
): Promise<TokenSet> {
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

	return pickAccessToken((await response.json()) as EntraTokens, refreshToken);
}
