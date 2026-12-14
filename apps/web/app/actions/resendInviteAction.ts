"use server";

import type {
	InviteEmailStatus,
	PostOrganizationsInvitesByInviteIdResendResponse,
} from "@repo/dtos";
import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { ApiError, apiFetch } from "@/lib/api/client";
import { DASHBOARD_PATHS } from "@/lib/rbac/route-access";

export type ResendInviteResult = {
	emailStatus?: InviteEmailStatus;
	error?: string;
};

export async function resendInviteServerAction(
	inviteId: string,
): Promise<ResendInviteResult> {
	const id = z.uuid().safeParse(inviteId);
	if (!id.success) return { error: "That invite doesn't exist." };

	try {
		const { emailStatus } =
			await apiFetch<PostOrganizationsInvitesByInviteIdResendResponse>(
				`/organizations/invites/${id.data}/resend`,
				{ method: "POST" },
			);
		revalidatePath(DASHBOARD_PATHS.team);
		return { emailStatus };
	} catch (error) {
		unstable_rethrow(error);
		if (error instanceof ApiError && error.code === "INVITE_NOT_RESENDABLE") {
			revalidatePath(DASHBOARD_PATHS.team);
			return {
				error: "This invite is no longer pending, so it can't be resent.",
			};
		}
		if (error instanceof ApiError && error.status === 404) {
			return { error: "That invite doesn't exist." };
		}
		return { error: "We couldn't resend the invite. Please try again." };
	}
}
