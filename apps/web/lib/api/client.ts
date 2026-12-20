import { createClient, createConfig } from "@repo/dtos/client";
import { cookies } from "next/headers";
import { getToken } from "next-auth/jwt";
import { needsRefresh, refreshAccessToken } from "@/lib/api/access-token";

export class ApiError extends Error {
	constructor(
		readonly status: number,
		readonly code?: string,
		message?: string,
	) {
		super(message ?? `API request failed with ${status}`);
		this.name = "ApiError";
	}
}

async function readSessionCookie() {
	const cookieHeader = (await cookies()).toString();
	const secret = process.env.AUTH_SECRET;
	const req = { headers: { cookie: cookieHeader } };
	return (
		(await getToken({ req, secret, secureCookie: true })) ??
		(await getToken({ req, secret, secureCookie: false }))
	);
}

async function getValidAccessToken(): Promise<string> {
	const token = await readSessionCookie();
	if (!token?.accessToken || token.sessionError) {
		throw new ApiError(401, "NO_SESSION", "Not signed in");
	}
	if (!needsRefresh(token.expiresAt)) return token.accessToken;
	if (!token.refreshToken) {
		throw new ApiError(401, "SESSION_EXPIRED", "Session expired");
	}
	try {
		return (await refreshAccessToken(token.refreshToken)).accessToken;
	} catch {
		throw new ApiError(401, "SESSION_EXPIRED", "Session expired");
	}
}

function readErrorBody(body: unknown): { code?: string; message?: string } {
	if (typeof body !== "object" || body === null) return {};
	const { code, message } = body as Record<string, unknown>;
	return {
		code: typeof code === "string" ? code : undefined,
		message: typeof message === "string" ? message : undefined,
	};
}

/**
 * Pass as `client` to the generated functions in `@repo/dtos/sdk`. Requests
 * carry the signed-in user's token; pass `auth` to send another one.
 */
export const api = createClient(
	createConfig({
		baseUrl: process.env.API_BASE_URL ?? "http://localhost:4000/v1",
		cache: "no-store",
		auth: () => getValidAccessToken(),
		throwOnError: true,
	}),
);

api.interceptors.error.use((error, response) => {
	if (!response || response.ok) return error;
	const { code, message } = readErrorBody(error);
	return new ApiError(response.status, code, message);
});

if (process.env.NODE_ENV === "production") {
	api.interceptors.request.use((request, options) => {
		options.responseValidator = undefined;
		return request;
	});
}
