import type { Role } from "@repo/dtos";
import type { Session } from "next-auth";

export const SIGN_IN_PATH = "/auth/sign-in";
export const ONBOARDING_PATH = "/onboarding";
export const DEFAULT_AUTHENTICATED_PATH = "/dashboard";

const PUBLIC_PATHS = ["/", SIGN_IN_PATH, "/pricing", "/about"] as const;

export const DASHBOARD_PATHS = {
	home: DEFAULT_AUTHENTICATED_PATH,
	tickets: "/dashboard/tickets",
	notifications: "/dashboard/notifications",
	analytics: "/dashboard/analytics",
	team: "/dashboard/team",
	departments: "/dashboard/departments",
	settings: "/dashboard/settings",
	accessLog: "/dashboard/access-log",
} as const;

const ROUTE_ACCESS_RULES: { pathPrefix: string; roles: Role[] }[] = [
	{ pathPrefix: "/admin", roles: ["OWNER", "ADMIN"] },
	{ pathPrefix: DASHBOARD_PATHS.analytics, roles: ["OWNER", "ADMIN"] },
	{ pathPrefix: DASHBOARD_PATHS.team, roles: ["OWNER", "ADMIN"] },
	{ pathPrefix: DASHBOARD_PATHS.departments, roles: ["OWNER", "ADMIN"] },
	{ pathPrefix: DASHBOARD_PATHS.settings, roles: ["OWNER", "ADMIN"] },
	{ pathPrefix: DASHBOARD_PATHS.accessLog, roles: ["OWNER"] },
];

export type SessionError =
	| "AccountDeactivated"
	| "SessionExpired"
	| "SessionUnavailable";

type User = Session["user"];

export function matchesPath(pathname: string, prefix: string): boolean {
	return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function isPublicPath(pathname: string): boolean {
	return PUBLIC_PATHS.some((path) =>
		path === "/" ? pathname === "/" : matchesPath(pathname, path),
	);
}

export function needsOnboarding(user: User): boolean {
	return user.status === "PENDING_ONBOARDING";
}

export function canAccess(role: Role | null | undefined, pathname: string) {
	const rule = ROUTE_ACCESS_RULES.find((entry) =>
		matchesPath(pathname, entry.pathPrefix),
	);
	return !rule || (!!role && rule.roles.includes(role));
}

export function defaultPathForUser(user: User): string {
	if (user.sessionError) return SIGN_IN_PATH;
	if (needsOnboarding(user)) return ONBOARDING_PATH;
	return DEFAULT_AUTHENTICATED_PATH;
}
