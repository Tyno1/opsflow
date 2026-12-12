import type { Session } from "next-auth";
import { describe, expect, it } from "vitest";
import {
	canAccess,
	DEFAULT_AUTHENTICATED_PATH,
	defaultPathForUser,
	isPublicPath,
	matchesPath,
	ONBOARDING_PATH,
	SIGN_IN_PATH,
} from "./route-access";

type User = Session["user"];
const user = (fields: Partial<User>) => fields as User;

describe("matchesPath", () => {
	it("matches exact paths", () => {
		expect(matchesPath("/dashboard", "/dashboard")).toBe(true);
	});

	it("matches nested prefixes", () => {
		expect(matchesPath("/dashboard/security", "/dashboard")).toBe(true);
	});

	it("does not match unrelated paths", () => {
		expect(matchesPath("/dash", "/dashboard")).toBe(false);
		expect(matchesPath("/about", "/pricing")).toBe(false);
	});
});

describe("isPublicPath", () => {
	it("treats marketing and auth entry paths as public", () => {
		expect(isPublicPath("/")).toBe(true);
		expect(isPublicPath(SIGN_IN_PATH)).toBe(true);
		expect(isPublicPath("/about")).toBe(true);
		expect(isPublicPath("/pricing")).toBe(true);
	});

	it("does not treat protected app routes as public", () => {
		expect(isPublicPath("/dashboard")).toBe(false);
		expect(isPublicPath("/tickets")).toBe(false);
	});

	it("requires an exact match for the root path", () => {
		expect(isPublicPath("/anything")).toBe(false);
	});
});

describe("canAccess", () => {
	it("limits organization admin pages to owners and admins", () => {
		for (const path of [
			"/dashboard/analytics",
			"/dashboard/team",
			"/dashboard/departments",
			"/dashboard/settings/domains",
		]) {
			expect(canAccess("OWNER", path)).toBe(true);
			expect(canAccess("ADMIN", path)).toBe(true);
			expect(canAccess("SPECIALIST", path)).toBe(false);
			expect(canAccess("REQUESTER", path)).toBe(false);
		}
	});

	it("limits the platform access log to owners", () => {
		expect(canAccess("OWNER", "/dashboard/access-log")).toBe(true);
		expect(canAccess("ADMIN", "/dashboard/access-log")).toBe(false);
	});

	it("limits /admin to owners and admins", () => {
		expect(canAccess("OWNER", "/admin")).toBe(true);
		expect(canAccess("ADMIN", "/admin/users")).toBe(true);
		expect(canAccess("SPECIALIST", "/admin")).toBe(false);
		expect(canAccess("REQUESTER", "/admin")).toBe(false);
		expect(canAccess(null, "/admin")).toBe(false);
	});

	it("opens every other page to every member", () => {
		expect(canAccess("REQUESTER", "/dashboard")).toBe(true);
		expect(canAccess("SPECIALIST", "/tickets/123")).toBe(true);
	});
});

describe("defaultPathForUser", () => {
	it("sends a pending user to onboarding", () => {
		expect(defaultPathForUser(user({ status: "PENDING_ONBOARDING" }))).toBe(
			ONBOARDING_PATH,
		);
	});

	it("sends an active member to the dashboard", () => {
		expect(defaultPathForUser(user({ status: "ACTIVE" }))).toBe(
			DEFAULT_AUTHENTICATED_PATH,
		);
	});

	it("sends any session error to sign-in, never onboarding", () => {
		for (const sessionError of [
			"AccountDeactivated",
			"SessionExpired",
			"SessionUnavailable",
		] as const) {
			expect(defaultPathForUser(user({ status: null, sessionError }))).toBe(
				SIGN_IN_PATH,
			);
		}
	});
});
