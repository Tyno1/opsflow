"use server";

import type { CreateOrganizationBootstrapRequest } from "@repo/dtos";
import { postOrganizationsBootstrap } from "@repo/dtos/sdk";
import { redirect } from "next/navigation";
import { ApiError, api } from "@/lib/api/client";
import { updateSession } from "@/lib/auth";
import { DEFAULT_AUTHENTICATED_PATH } from "@/lib/rbac/route-access";
import {
	type CreateOrganizationFieldErrors,
	readCreateOrganizationForm,
	validateCreateOrganization,
} from "./validations/createOrganization";

export type CreateOrganizationState = {
	values: CreateOrganizationBootstrapRequest;
	fieldErrors?: CreateOrganizationFieldErrors;
	formError?: string;
};

export async function createOrganizationServerAction(
	_previousState: CreateOrganizationState,
	formData: FormData,
): Promise<CreateOrganizationState> {
	const values = readCreateOrganizationForm(formData);

	const { data, fieldErrors } = validateCreateOrganization(values);
	if (!data) return { values, fieldErrors };

	try {
		await postOrganizationsBootstrap({ client: api, body: data });
	} catch (error) {
		if (error instanceof ApiError && error.code === "HANDLE_TAKEN") {
			return {
				values,
				fieldErrors: { handle: "That handle is taken. Try another." },
			};
		}
		if (error instanceof ApiError && error.code === "DOMAIN_CLAIMED") {
			return {
				values,
				formError:
					"Your company's domain is already verified by an organization on Opsflow. Ask someone there to invite you.",
			};
		}
		return {
			values,
			formError: "We couldn't create your organization. Please try again.",
		};
	}

	await updateSession({});
	redirect(DEFAULT_AUTHENTICATED_PATH);
}
