import { cookies } from "next/headers";
import { getToken } from "next-auth/jwt";
import { needsRefresh, refreshApiToken } from "@/lib/api/api-token";


const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:4000/v1";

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


async function getValidApiToken(): Promise<string> {
	const token = await readSessionCookie();
	if (!token?.apiToken || token.sessionError) {
		throw new ApiError(401, "NO_SESSION", "Not signed in");
	}
	if (!needsRefresh(token.expiresAt)) return token.apiToken;
	if (!token.refreshToken) {
		throw new ApiError(401, "SESSION_EXPIRED", "Session expired");
	}
	try {
		return (await refreshApiToken(token.refreshToken)).apiToken;
	} catch {
		throw new ApiError(401, "SESSION_EXPIRED", "Session expired");
	}
}

export async function apiFetch<T>(
	path: string,
	init: Omit<RequestInit, "body"> & { body?: unknown } = {},
): Promise<T> {
	const { body, headers, ...rest } = init;
	const response = await fetch(`${API_BASE_URL}${path}`, {
		cache: "no-store",
		...rest,
		headers: {
			...(body === undefined ? {} : { "Content-Type": "application/json" }),
			...headers,
			Authorization: `Bearer ${await getValidApiToken()}`,
		},
		body: body === undefined ? undefined : JSON.stringify(body),
	});

	if (!response.ok) {
		const error = (await response.json().catch(() => null)) as {
			code?: string;
			message?: string;
		} | null;
		throw new ApiError(response.status, error?.code, error?.message);
	}

	if (response.status === 204) return undefined as T;
	return (await response.json()) as T;
}
