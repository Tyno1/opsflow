"use server";

import { signIn, signOut } from "@/lib/auth";
import {
	DEFAULT_AUTHENTICATED_PATH,
	SIGN_IN_PATH,
} from "@/lib/rbac/route-access";

export async function signInAction() {
	return await signIn(
		"microsoft-entra-id",
		{ redirectTo: DEFAULT_AUTHENTICATED_PATH },
		{ prompt: "login" },
	);
}

export async function signOutAction() {
	return await signOut({ redirectTo: SIGN_IN_PATH });
}
