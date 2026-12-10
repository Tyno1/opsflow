import type { NextFetchEvent } from "next/server";
import { NextResponse } from "next/server";
import type { NextAuthRequest } from "next-auth";
import { auth } from "@/lib/auth";
import {
	DEFAULT_AUTHENTICATED_PATH,
	defaultPathForUser,
	isPublicPath,
	matchesPath,
	ONBOARDING_PATH,
	ROUTE_ACCESS_RULES,
	SIGN_IN_PATH,
	sessionErrorFor,
} from "./lib/rbac/route-access";

export default auth((req: NextAuthRequest, _event: NextFetchEvent) => {
	const { pathname } = req.nextUrl;

	if (pathname.startsWith("/api/")) {
		return NextResponse.next();
	}

	const user = req.auth?.user;

	if (isPublicPath(pathname)) {
		if (!user) {
			return NextResponse.next();
		}

		const destination = defaultPathForUser(user);
		if (destination !== pathname) {
			return NextResponse.redirect(new URL(destination, req.url));
		}

		return NextResponse.next();
	}

	if (!user) {
		return NextResponse.redirect(new URL(SIGN_IN_PATH, req.url));
	}

	const sessionError = sessionErrorFor(user);
	if (sessionError) {
		const signIn = new URL(SIGN_IN_PATH, req.url);
		signIn.searchParams.set("error", sessionError);
		return NextResponse.redirect(signIn);
	}

	if (user.needsOnboarding || user.status === "PENDING_ONBOARDING") {
		if (!matchesPath(pathname, ONBOARDING_PATH)) {
			return NextResponse.redirect(new URL(ONBOARDING_PATH, req.url));
		}

		return NextResponse.next();
	}

	const rule = ROUTE_ACCESS_RULES.find((entry) =>
		matchesPath(pathname, entry.pathPrefix),
	);

	if (rule && (!user.role || !rule.roles.includes(user.role))) {
		return NextResponse.redirect(new URL(DEFAULT_AUTHENTICATED_PATH, req.url));
	}

	return NextResponse.next();
});

export const config = {
	matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
