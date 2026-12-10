import type { Role, UserStatus } from "@repo/dtos";
import NextAuth, { type NextAuthResult } from "next-auth";
import type { JWT } from "next-auth/jwt";
import MicrosoftEntraID from "next-auth/providers/microsoft-entra-id";
import {
	needsRefresh,
	pickApiToken,
	refreshApiToken,
	requestedScopes,
	TokenRefreshError,
} from "@/lib/api/api-token";
import { SessionSyncError, syncAppSession } from "@/lib/api/sync-app-session";
import type { SessionError } from "@/lib/rbac/route-access";

const ciamTenantId = process.env.AUTH_CIAM_TENANT_ID ?? "";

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
					sub: string;
					oid?: string;
					name?: string;
					preferred_username?: string;
					email?: string;
					emails?: string[];
				};
				return {
					id: claims.oid ?? claims.sub,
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
					Object.assign(token, pickApiToken(account));
				} catch {
					return clearMembership(token, "SessionUnavailable");
				}
				return syncMembership(token);
			}

			if (!token.apiToken) {
				return token.sessionError
					? token
					: clearMembership(token, "SessionExpired");
			}

			if (needsRefresh(token.expiresAt)) {
				if (!token.refreshToken)
					return clearMembership(token, "SessionExpired");
				try {
					Object.assign(token, await refreshApiToken(token.refreshToken));
				} catch (error) {
					return clearMembership(
						token,
						error instanceof TokenRefreshError &&
							error.status >= 400 &&
							error.status < 500
							? "SessionExpired"
							: "SessionUnavailable",
					);
				}
				return syncMembership(token);
			}

			if (trigger === "update") return syncMembership(token);

			return token;
		},
		async session({ session, token }) {
			if (session.user) {
				session.user.id = token.userId ?? token.sub ?? "";
				session.user.externalId = token.externalId ?? undefined;
				session.user.email = token.email ?? "";
				session.user.role = token.role ?? null;
				session.user.status = token.status ?? null;
				session.user.organizationId = token.organizationId ?? null;
				session.user.needsOnboarding = token.needsOnboarding ?? false;
				session.user.sessionError = token.sessionError;
			}

			return session;
		},
	},
});

async function syncMembership(token: JWT): Promise<JWT> {
	try {
		const { user, needsOnboarding } = await syncAppSession(
			token.apiToken ?? "",
		);
		token.userId = user.id;
		token.externalId = user.externalId;
		token.role = user.role;
		token.status = user.status;
		token.organizationId = user.organizationId;
		token.needsOnboarding = needsOnboarding;
		token.sessionError = undefined;
		return token;
	} catch (error) {
		return clearMembership(
			token,
			error instanceof SessionSyncError && error.code === "ACCOUNT_DEACTIVATED"
				? "AccountDeactivated"
				: "SessionUnavailable",
		);
	}
}

function clearMembership(token: JWT, error: SessionError): JWT {
	token.userId = null;
	token.externalId = null;
	token.role = null;
	token.status = null;
	token.organizationId = null;
	token.needsOnboarding = false;
	token.sessionError = error;
	return token;
}

declare module "@auth/core/jwt" {
	interface JWT {
		userId?: string | null;
		externalId?: string | null;
		/** Access token for the API (AUTH_API_SCOPE). */
		apiToken?: string;
		expiresAt?: number;
		refreshToken?: string;
		role?: Role | null;
		status?: UserStatus | null;
		organizationId?: string | null;
		needsOnboarding?: boolean;
		sessionError?: SessionError;
	}
}

declare module "next-auth" {
	interface Session {
		user: {
			id: string;
			externalId?: string;
			email: string;
			role?: Role | null;
			status?: UserStatus | null;
			organizationId?: string | null;
			needsOnboarding?: boolean;
			/** Set when sign-in succeeded at Entra ID but the app session could not be established. */
			sessionError?: SessionError;
		};
	}
}

export const handlers: NextAuthResult["handlers"] = result.handlers;
export const auth: NextAuthResult["auth"] = result.auth;
export const signIn: NextAuthResult["signIn"] = result.signIn;
export const signOut: NextAuthResult["signOut"] = result.signOut;
