"use server";

import type { InviteEmailStatus } from "@repo/dtos";
import { postOrganizationsInvites } from "@repo/dtos/sdk";
import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { ApiError, api } from "@/lib/api/client";
import { getCurrentOrganization } from "@/lib/api/organization/getCurrentOrganization";
import { buildInviteMessage } from "@/lib/invites/invite-message";
import { DASHBOARD_PATHS } from "@/lib/rbac/route-access";
import {
	type CreateInviteFieldErrors,
	type CreateInviteValues,
	readCreateInviteForm,
	validateCreateInvite,
} from "./validations/createInvite";

export type CreateInviteState = {
	values: CreateInviteValues;
	fieldErrors?: CreateInviteFieldErrors;
	formError?: string;
	created?: { email: string; message: string; emailStatus: InviteEmailStatus };
};

function describeCreateInviteError(
	error: unknown,
): Pick<CreateInviteState, "fieldErrors" | "formError"> {
	if (!(error instanceof ApiError)) {
		return { formError: "We couldn't create the invite. Please try again." };
	}
	if (error.code === "ROLE_NOT_INVITABLE") {
		return { fieldErrors: { role: "This role can't be given by invite." } };
	}
	if (error.status === 409) {
		return {
			fieldErrors: { email: "This email already has a pending invite." },
		};
	}
	if (error.status === 403) {
		return { formError: "You don't have permission to invite people." };
	}
	return { formError: "We couldn't create the invite. Please try again." };
}

export async function createInviteServerAction(
	_previousState: CreateInviteState,
	formData: FormData,
): Promise<CreateInviteState> {
	const values = readCreateInviteForm(formData);

	const { data, fieldErrors } = validateCreateInvite(values);
	if (!data) return { values, fieldErrors };

	try {
		const [{ data: invite }, organization] = await Promise.all([
			postOrganizationsInvites({ client: api, body: data }),
			getCurrentOrganization(),
		]);
		revalidatePath(DASHBOARD_PATHS.team);
		return {
			values,
			created: {
				email: invite.email,
				message: buildInviteMessage(invite, organization.name),
				emailStatus: invite.emailStatus,
			},
		};
	} catch (error) {
		unstable_rethrow(error);
		return { values, ...describeCreateInviteError(error) };
	}
}
