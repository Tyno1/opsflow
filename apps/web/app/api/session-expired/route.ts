import { signOut } from "@/lib/auth";
import { SIGN_IN_PATH } from "@/lib/rbac/route-access";

export async function GET() {
	await signOut({ redirectTo: `${SIGN_IN_PATH}?error=SessionExpired` });
}
