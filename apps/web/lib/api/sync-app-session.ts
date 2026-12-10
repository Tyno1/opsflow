import type { PostAuthSessionResponse } from "@repo/dtos";

const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:4000/v1";

export class SessionSyncError extends Error {
	constructor(
		readonly status: number,
		readonly code?: string,
	) {
		super(
			`POST /auth/session failed with ${status}${code ? ` (${code})` : ""}`,
		);
		this.name = "SessionSyncError";
	}
}

export async function syncAppSession(
	apiToken: string,
): Promise<PostAuthSessionResponse> {
	const response = await fetch(`${API_BASE_URL}/auth/session`, {
		method: "POST",
		headers: { Authorization: `Bearer ${apiToken}` },
	});

	if (!response.ok) {
		const body = (await response.json().catch(() => null)) as {
			code?: string;
		} | null;
		throw new SessionSyncError(response.status, body?.code);
	}

	return response.json();
}
