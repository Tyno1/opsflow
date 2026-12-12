"use server";

import type { CreateOrganizationBootstrapRequest } from "@repo/dtos";
import { redirect } from "next/navigation";
import { ApiError, apiFetch } from "@/lib/api/client";
import { updateSession } from "@/lib/auth";
import { DEFAULT_AUTHENTICATED_PATH } from "@/lib/rbac/route-access";
import {
	type CreateOrganisationFieldErrors,
	readCreateOrganisationForm,
	validateCreateOrganisation,
} from "./validations/createOrganisation";

export type CreateOrganisationState = {
	values: CreateOrganizationBootstrapRequest;
	fieldErrors?: CreateOrganisationFieldErrors;
	formError?: string;
};

export async function createOrganisationServerAction(
	_previousState: CreateOrganisationState,
	formData: FormData,
): Promise<CreateOrganisationState> {
	const values = readCreateOrganisationForm(formData);

	const { data, fieldErrors } = validateCreateOrganisation(values);
	if (!data) return { values, fieldErrors };

	try {
		await apiFetch("/organizations/bootstrap", { method: "POST", body: data });
	} catch (error) {
		if (error instanceof ApiError && error.status === 409) {
			return {
				values,
				fieldErrors: { handle: "That handle is taken. Try another." },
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
