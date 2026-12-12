import { redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "@/lib/auth";
import { SIGN_IN_PATH } from "./rbac/route-access";

export const getSession = cache(() => auth());

export const requireSession = cache(async () => {
	const session = await getSession();
	if (!session?.user || session.user.sessionError) redirect(SIGN_IN_PATH);
	return session;
});
