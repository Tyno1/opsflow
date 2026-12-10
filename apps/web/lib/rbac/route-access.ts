import type { Role } from "@repo/dtos";
import type { Session } from "next-auth";

export const SIGN_IN_PATH = "/auth/sign-in";
export const ONBOARDING_PATH = "/onboarding";
export const DEFAULT_AUTHENTICATED_PATH = "/dashboard";

export const PUBLIC_PATHS = [
	"/",
	SIGN_IN_PATH,
	"/register",
	"/pricing",
	"/about",
] as const;

export type RouteAccessRule = {
	pathPrefix: string;
	roles: Role[];
};

export const ROUTE_ACCESS_RULES: RouteAccessRule[] = [
	{
		pathPrefix: "/admin",
		roles: ["OWNER", "ADMIN"],
	},
	{
		pathPrefix: "/tickets",
		roles: ["OWNER", "ADMIN", "SPECIALIST", "REQUESTER"],
	},
	{
		pathPrefix: "/dashboard",
		roles: ["OWNER", "ADMIN", "SPECIALIST", "REQUESTER"],
	},
];

export function matchesPath(pathname: string, prefix: string): boolean {
	return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function isPublicPath(pathname: string): boolean {
	return PUBLIC_PATHS.some((path) =>
		path === "/" ? pathname === "/" : matchesPath(pathname, path),
	);
}

/** Why a signed-in user can't use the app; shown on the sign-in page. */
export type SessionError =
	| "AccountDeactivated"
	| "SessionExpired"
	| "SessionUnavailable";

export function sessionErrorFor(user: Session["user"]): SessionError | null {
	if (user.sessionError) return user.sessionError;
	if (user.status === "DEACTIVATED") return "AccountDeactivated";
	return null;
}

export function defaultPathForUser(user: Session["user"]) {
	if (sessionErrorFor(user)) {
		return SIGN_IN_PATH;
	}

	if (user.needsOnboarding || user.status === "PENDING_ONBOARDING") {
		return ONBOARDING_PATH;
	}

	return DEFAULT_AUTHENTICATED_PATH;
}
