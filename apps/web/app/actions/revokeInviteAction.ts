"use server";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { ApiError, apiFetch } from "@/lib/api/client";
import { DASHBOARD_PATHS } from "@/lib/rbac/route-access";

export type RevokeInviteResult = { error?: string };

export async function revokeInviteServerAction(
	inviteId: string,
): Promise<RevokeInviteResult> {
	const id = z.uuid().safeParse(inviteId);
	if (!id.success) return { error: "That invite doesn't exist." };

	try {
		await apiFetch(`/organizations/invites/${id.data}`, { method: "DELETE" });
	} catch (error) {
		unstable_rethrow(error);
		if (error instanceof ApiError && error.status === 409) {
			return { error: "This invite has already been accepted." };
		}
		if (!(error instanceof ApiError && error.status === 404)) {
			return { error: "We couldn't revoke the invite. Please try again." };
		}
	}

	revalidatePath(DASHBOARD_PATHS.team);
	return {};
}
