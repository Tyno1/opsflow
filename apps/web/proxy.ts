import type { NextFetchEvent } from "next/server";
import { NextResponse } from "next/server";
import type { NextAuthRequest } from "next-auth";
import { auth } from "@/lib/auth";
import {
	canAccess,
	defaultPathForUser,
	isPublicPath,
	matchesPath,
	needsOnboarding,
	ONBOARDING_PATH,
	SIGN_IN_PATH,
} from "@/lib/rbac/route-access";

export default auth((req: NextAuthRequest, _event: NextFetchEvent) => {
	const { pathname, searchParams } = req.nextUrl;
	const user = req.auth?.user;
	const redirectTo = (path: string) =>
		NextResponse.redirect(new URL(path, req.url));

	if (!user) {
		return isPublicPath(pathname)
			? NextResponse.next()
			: redirectTo(SIGN_IN_PATH);
	}

	if (user.sessionError) {
		return pathname === SIGN_IN_PATH &&
			searchParams.get("error") === user.sessionError
			? NextResponse.next()
			: redirectTo(`${SIGN_IN_PATH}?error=${user.sessionError}`);
	}

	const home = defaultPathForUser(user);
	if (isPublicPath(pathname)) return redirectTo(home);

	if (needsOnboarding(user) !== matchesPath(pathname, ONBOARDING_PATH)) {
		return redirectTo(home);
	}

	if (!canAccess(user.role, pathname)) return redirectTo(home);

	return NextResponse.next();
});

export const config = {
	matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
