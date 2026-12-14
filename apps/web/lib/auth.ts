import type { PostAuthSessionResponse, Role, UserStatus } from "@repo/dtos";
import NextAuth, { type NextAuthResult } from "next-auth";
import type { JWT } from "next-auth/jwt";
import MicrosoftEntraID from "next-auth/providers/microsoft-entra-id";
import {
	needsRefresh,
	pickAccessToken,
	refreshAccessToken,
	requestedScopes,
	TokenRefreshError,
} from "@/lib/api/access-token";
import { ApiError, callApi } from "@/lib/api/client";
import type { SessionError } from "@/lib/rbac/route-access";

const ciamTenantId = process.env.AUTH_CIAM_TENANT_ID ?? "";

function clearMembership(token: JWT, error: SessionError): JWT {
	token.userId = null;
	token.role = null;
	token.status = null;
	token.organizationId = null;
	token.sessionError = error;
	return token;
}

async function syncMembership(token: JWT): Promise<JWT> {
	try {
		const { user } = await callApi<PostAuthSessionResponse>(
			"/auth/session",
			token.accessToken ?? "",
			{ method: "POST" },
		);
		token.userId = user.id;
		token.role = user.role;
		token.status = user.status;
		token.organizationId = user.organizationId;
		token.sessionError = undefined;
		return token;
	} catch (error) {
		if (error instanceof ApiError && error.code === "ACCOUNT_DEACTIVATED") {
			return clearMembership(token, "AccountDeactivated");
		}
		console.error("Could not load the user's membership from the API", error);
		return clearMembership(token, "SessionUnavailable");
	}
}

const result = NextAuth({
	trustHost: true,
	providers: [
		MicrosoftEntraID({
			clientId: process.env.AUTH_ENTRA_ID_CLIENT_ID ?? "",
			clientSecret: process.env.AUTH_ENTRA_ID_CLIENT_SECRET ?? "",
			issuer: `https://${ciamTenantId}.ciamlogin.com/${ciamTenantId}/v2.0`,
			authorization: {
				params: {
					scope: requestedScopes,
				},
			},
			profile(profile) {
				const claims = profile as {
					oid?: string;
					name?: string;
					preferred_username?: string;
					email?: string;
					emails?: string[];
				};
				if (!claims.oid) throw new Error("ID token has no oid claim");
				return {
					id: claims.oid,
					name: claims.name ?? claims.preferred_username,
					email: claims.email ?? claims.emails?.[0] ?? null,
					image: null,
				};
			},
		}),
	],
	callbacks: {
		async jwt({ token, account, trigger }) {
			if (account) {
				try {
					Object.assign(token, pickAccessToken(account));
				} catch {
					return clearMembership(token, "SessionUnavailable");
				}
				return syncMembership(token);
			}

			if (!token.accessToken) {
				return token.sessionError
					? token
					: clearMembership(token, "SessionExpired");
			}

			if (needsRefresh(token.expiresAt)) {
				if (!token.refreshToken)
					return clearMembership(token, "SessionExpired");
				try {
					Object.assign(token, await refreshAccessToken(token.refreshToken));
				} catch (error) {
					if (
						error instanceof TokenRefreshError &&
						error.status >= 400 &&
						error.status < 500
					) {
						return clearMembership(token, "SessionExpired");
					}
					console.error("Could not refresh the access token", error);
					return clearMembership(token, "SessionUnavailable");
				}
				return syncMembership(token);
			}

			if (trigger === "update" || token.sessionError === "SessionUnavailable") {
				return syncMembership(token);
			}

			return token;
		},
		async session({ session, token }) {
			if (session.user) {
				session.user.id = token.userId ?? "";
				session.user.email = token.email ?? "";
				session.user.role = token.role ?? null;
				session.user.status = token.status ?? null;
				session.user.organizationId = token.organizationId ?? null;
				session.user.sessionError = token.sessionError;
			}

			return session;
		},
	},
});

declare module "@auth/core/jwt" {
	interface JWT {
		userId?: string | null;
		accessToken?: string;
		expiresAt?: number;
		refreshToken?: string;
		role?: Role | null;
		status?: UserStatus | null;
		organizationId?: string | null;
		sessionError?: SessionError;
	}
}

declare module "next-auth" {
	interface Session {
		user: {
			id: string;
			email: string;
			role?: Role | null;
			status?: UserStatus | null;
			organizationId?: string | null;
			/** Set when sign-in succeeded at Entra ID but the app session could not be established. */
			sessionError?: SessionError;
		};
	}
}

export const handlers: NextAuthResult["handlers"] = result.handlers;
export const auth: NextAuthResult["auth"] = result.auth;
export const signIn: NextAuthResult["signIn"] = result.signIn;
export const signOut: NextAuthResult["signOut"] = result.signOut;
/**
 * Re-reads the user's membership from the API (the jwt callback runs with
 * trigger "update") and saves it in the session cookie. Call it from a server
 * action after anything that changes the user's own status or role.
 */
export const updateSession: NextAuthResult["unstable_update"] =
	result.unstable_update;
