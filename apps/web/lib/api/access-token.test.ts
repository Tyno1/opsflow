// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const NOW = 1_800_000_000;
const API_SCOPE = "api://opsflow-api/access";
const SCOPES = `openid profile email offline_access ${API_SCOPE}`;

/** Loads the module fresh, since it reads AUTH_API_SCOPE when imported. */
async function load(apiScope = API_SCOPE) {
	vi.resetModules();
	vi.stubEnv("AUTH_CIAM_TENANT_ID", "tenant");
	vi.stubEnv("AUTH_ENTRA_ID_CLIENT_ID", "web-client");
	vi.stubEnv("AUTH_ENTRA_ID_CLIENT_SECRET", "secret");
	vi.stubEnv("AUTH_API_SCOPE", apiScope);
	return import("./access-token");
}

beforeEach(() => {
	vi.useFakeTimers();
	vi.setSystemTime(NOW * 1000);
	vi.stubGlobal("fetch", vi.fn());
});

afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllEnvs();
	vi.unstubAllGlobals();
});

describe("pickAccessToken", () => {
	it("keeps the access token and the expiry Auth.js computed at sign-in", async () => {
		const { pickAccessToken, requestedScopes } = await load();

		const set = pickAccessToken({
			access_token: "access-1",
			refresh_token: "rt",
			expires_at: NOW + 1800,
		});

		expect(set).toEqual({
			accessToken: "access-1",
			expiresAt: NOW + 1800,
			refreshToken: "rt",
		});
		expect(requestedScopes).toBe(SCOPES);
	});

	it("computes the expiry from expires_in when there is no expires_at", async () => {
		const { pickAccessToken } = await load();
		const set = pickAccessToken({ access_token: "a", expires_in: 3600 });
		expect(set.expiresAt).toBe(NOW + 3600);
	});

	it("accepts expires_in sent as a string", async () => {
		const { pickAccessToken } = await load();
		const set = pickAccessToken({ access_token: "a", expires_in: "3600" });
		expect(set.expiresAt).toBe(NOW + 3600);
	});

	it("treats a response with no expiry as already expired", async () => {
		const { pickAccessToken, needsRefresh } = await load();
		const set = pickAccessToken({ access_token: "a" });
		expect(set.expiresAt).toBe(NOW);
		expect(needsRefresh(set.expiresAt)).toBe(true);
	});

	it("fails when Entra returned no access token", async () => {
		const { pickAccessToken } = await load();
		expect(() => pickAccessToken({ expires_in: 3600 })).toThrow(
			/no access token/,
		);
	});

	it("fails when AUTH_API_SCOPE is not set", async () => {
		const { pickAccessToken } = await load("");
		expect(() => pickAccessToken({ access_token: "a" })).toThrow(
			/AUTH_API_SCOPE is not set/,
		);
	});
});

describe("needsRefresh", () => {
	it("is true within a minute of expiry, or with no expiry", async () => {
		const { needsRefresh } = await load();
		expect(needsRefresh(NOW + 3600)).toBe(false);
		expect(needsRefresh(NOW + 30)).toBe(true);
		expect(needsRefresh(NOW - 1)).toBe(true);
		expect(needsRefresh(undefined)).toBe(true);
	});
});

describe("refreshAccessToken", () => {
	it("posts the refresh token to the tenant's token endpoint", async () => {
		const { refreshAccessToken } = await load();
		vi.mocked(fetch).mockResolvedValue(
			Response.json({
				access_token: "access-2",
				refresh_token: "rt-2",
				expires_in: 3600,
			}),
		);

		const set = await refreshAccessToken("rt-1");

		expect(set).toEqual({
			accessToken: "access-2",
			expiresAt: NOW + 3600,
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
			scope: SCOPES,
		});
	});

	it("keeps the old refresh token if Entra did not rotate it", async () => {
		const { refreshAccessToken } = await load();
		vi.mocked(fetch).mockResolvedValue(
			Response.json({ access_token: "access-2", expires_in: 3600 }),
		);
		expect((await refreshAccessToken("rt-1")).refreshToken).toBe("rt-1");
	});

	it("throws TokenRefreshError with Entra's error code", async () => {
		const { refreshAccessToken, TokenRefreshError } = await load();
		vi.mocked(fetch).mockResolvedValue(
			Response.json({ error: "invalid_grant" }, { status: 400 }),
		);

		const error = await refreshAccessToken("revoked").catch((e: unknown) => e);
		expect(error).toBeInstanceOf(TokenRefreshError);
		expect(error).toMatchObject({ status: 400, code: "invalid_grant" });
	});
});
