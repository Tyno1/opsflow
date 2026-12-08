import type { PostAuthSessionResponse } from "@repo/dtos";

const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:4000/v1";

export async function syncAppSession(
	idToken: string,
	options?: { organizationSubdomain?: string },
): Promise<PostAuthSessionResponse> {
	const response = await fetch(`${API_BASE_URL}/auth/session`, {
		method: "POST",
		headers: {
			Authorization: `Bearer ${idToken}`,
			"Content-Type": "application/json",
		},
		body: JSON.stringify({
			organizationSubdomain: options?.organizationSubdomain,
		}),
	});

	if (!response.ok) {
		throw new Error(
			`POST /auth/session failed: ${response.status} ${response.statusText}`,
		);
	}

	return response.json() ;
}
