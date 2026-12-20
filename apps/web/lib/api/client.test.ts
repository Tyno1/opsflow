// @vitest-environment node
import { getOrganizationsInvites, getUsers } from "@repo/dtos/sdk";
import { getToken } from "next-auth/jwt";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, api } from "./client";

vi.mock("next/headers", () => ({
	cookies: async () => ({ toString: () => "" }),
}));
vi.mock("next-auth/jwt", () => ({ getToken: vi.fn() }));

const getTokenMock = vi.mocked(getToken);

function jsonResponse(status: number, body: unknown) {
	return new Response(JSON.stringify(body), {
		status,
		headers: { "Content-Type": "application/json" },
	});
}

const emptyUserPage = { data: [], offset: 20, limit: 10, total: 0 };

beforeEach(() => {
	getTokenMock.mockReset();
	getTokenMock.mockResolvedValue({
		accessToken: "access-token",
		expiresAt: Math.floor(Date.now() / 1000) + 3600,
	});
});

describe("api client", () => {
	it("sends the session's token and the query, and returns the data", async () => {
		const fetch = vi.fn(async () => jsonResponse(200, emptyUserPage));

		const { data } = await getUsers({
			client: api,
			fetch,
			query: { offset: 20, limit: 10, role: "ADMIN" },
		});

		expect(data).toEqual(emptyUserPage);
		const [request] = fetch.mock.calls[0] as unknown as [Request];
		expect(request.method).toBe("GET");
		expect(request.headers.get("Authorization")).toBe("Bearer access-token");
		const url = new URL(request.url);
		expect(url.pathname).toBe("/v1/users");
		expect(Object.fromEntries(url.searchParams)).toEqual({
			offset: "20",
			limit: "10",
			role: "ADMIN",
		});
	});

	it("turns an error response into an ApiError with its code", async () => {
		const fetch = vi.fn(async () =>
			jsonResponse(409, {
				code: "INVITE_NOT_RESENDABLE",
				message: "Not pending",
			}),
		);

		const error = await getUsers({ client: api, fetch }).catch((e) => e);

		expect(error).toBeInstanceOf(ApiError);
		expect(error).toMatchObject({
			status: 409,
			code: "INVITE_NOT_RESENDABLE",
			message: "Not pending",
		});
	});

	it("keeps the status when the error response has no JSON body", async () => {
		const fetch = vi.fn(
			async () => new Response("Bad gateway", { status: 502 }),
		);

		const error = await getUsers({ client: api, fetch }).catch((e) => e);

		expect(error).toBeInstanceOf(ApiError);
		expect(error).toMatchObject({ status: 502, code: undefined });
	});

	it("fails with NO_SESSION before calling the API when signed out", async () => {
		getTokenMock.mockResolvedValue(null);
		const fetch = vi.fn();

		const error = await getUsers({ client: api, fetch }).catch((e) => e);

		expect(error).toBeInstanceOf(ApiError);
		expect(error).toMatchObject({ status: 401, code: "NO_SESSION" });
		expect(fetch).not.toHaveBeenCalled();
	});

	it("rejects a response that doesn't match the API contract", async () => {
		const fetch = vi.fn(async () =>
			jsonResponse(200, [{ id: "not-an-invite" }]),
		);

		const error = await getOrganizationsInvites({ client: api, fetch }).catch(
			(e) => e,
		);

		expect(error).not.toBeInstanceOf(ApiError);
		expect(error).toBeInstanceOf(Error);
	});
});
