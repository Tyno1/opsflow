// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** An unsigned JWT with the given claims: enough for reading `exp`. */
function jwt(claims: Record<string, unknown>) {
	const part = (value: object) =>
		Buffer.from(JSON.stringify(value)).toString("base64url");
	return `${part({ alg: "none" })}.${part(claims)}.sig`;
}

const now = () => Math.floor(Date.now() / 1000);

const API_SCOPE = "api://opsflow-api/access";

/** Loads the module fresh, since it reads AUTH_API_SCOPE when imported. */
async function load(apiScope = API_SCOPE) {
	vi.resetModules();
	vi.stubEnv("AUTH_CIAM_TENANT_ID", "tenant");
	vi.stubEnv("AUTH_ENTRA_ID_CLIENT_ID", "web-client");
	vi.stubEnv("AUTH_ENTRA_ID_CLIENT_SECRET", "secret");
	vi.stubEnv("AUTH_API_SCOPE", apiScope);
	return import("./api-token");
}

beforeEach(() => {
	vi.stubGlobal("fetch", vi.fn());
});

afterEach(() => {
	vi.unstubAllEnvs();
	vi.unstubAllGlobals();
});

describe("pickApiToken", () => {
	it("sends the access token, never the ID token", async () => {
		const { pickApiToken, requestedScopes } = await load();
		const accessToken = jwt({ exp: now() + 1800 });

		const set = pickApiToken({
			id_token: jwt({ exp: now() + 3600 }),
			access_token: accessToken,
			refresh_token: "rt",
		});

		expect(set).toEqual({
			apiToken: accessToken,
			expiresAt: now() + 1800,
			refreshToken: "rt",
		});
		expect(requestedScopes).toBe(
			`openid profile email offline_access ${API_SCOPE}`,
		);
	});

	it("fails when Entra returned no access token", async () => {
		const { pickApiToken } = await load();
		expect(() => pickApiToken({ id_token: jwt({ exp: 1 }) })).toThrow(
			/no access token/,
		);
	});

	it("fails when AUTH_API_SCOPE is not set", async () => {
		const { pickApiToken } = await load("");
		expect(() =>
			pickApiToken({ access_token: jwt({ exp: now() + 1800 }) }),
		).toThrow(/AUTH_API_SCOPE is not set/);
	});
});

describe("needsRefresh", () => {
	it("is true within a minute of expiry, or with no expiry", async () => {
		const { needsRefresh } = await load();
		expect(needsRefresh(now() + 3600)).toBe(false);
		expect(needsRefresh(now() + 30)).toBe(true);
		expect(needsRefresh(now() - 1)).toBe(true);
		expect(needsRefresh(undefined)).toBe(true);
	});
});

describe("refreshApiToken", () => {
	it("posts the refresh token to the tenant's token endpoint", async () => {
		const { refreshApiToken } = await load();
		const accessToken = jwt({ exp: now() + 3600 });
		vi.mocked(fetch).mockResolvedValue(
			Response.json({ access_token: accessToken, refresh_token: "rt-2" }),
		);

		const set = await refreshApiToken("rt-1");

		expect(set).toEqual({
			apiToken: accessToken,
			expiresAt: now() + 3600,
			refreshToken: "rt-2",
		});
		const [url, init] = vi.mocked(fetch).mock.calls[0] ?? [];
		expect(url).toBe("https://tenant.ciamlogin.com/tenant/oauth2/v2.0/token");
		const body = new URLSearchParams(init?.body as URLSearchParams);
		expect(Object.fromEntries(body)).toEqual({
			grant_type: "refresh_token",
			client_id: "web-client",
			client_secret: "secret",
			refresh_token: "rt-1",
			scope: `openid profile email offline_access ${API_SCOPE}`,
		});
	});

	it("keeps the old refresh token if Entra did not rotate it", async () => {
		const { refreshApiToken } = await load();
		vi.mocked(fetch).mockResolvedValue(
			Response.json({ access_token: jwt({ exp: now() + 3600 }) }),
		);
		expect((await refreshApiToken("rt-1")).refreshToken).toBe("rt-1");
	});

	it("throws TokenRefreshError with Entra's error code", async () => {
		const { refreshApiToken, TokenRefreshError } = await load();
		vi.mocked(fetch).mockResolvedValue(
			Response.json({ error: "invalid_grant" }, { status: 400 }),
		);

		const error = await refreshApiToken("revoked").catch((e: unknown) => e);
		expect(error).toBeInstanceOf(TokenRefreshError);
		expect(error).toMatchObject({ status: 400, code: "invalid_grant" });
	});
});
