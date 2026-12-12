import type { CreateOrganizationBootstrapRequest } from "@repo/dtos";
import { zCreateOrganizationBootstrapRequest } from "@repo/dtos/validation";
import { z } from "zod";

export type CreateOrganizationField = keyof CreateOrganizationBootstrapRequest;
export type CreateOrganizationFieldErrors = Partial<
	Record<CreateOrganizationField, string>
>;

type IssueCode = z.core.$ZodIssue["code"];

const FIELD_MESSAGES: Record<
	CreateOrganizationField,
	Partial<Record<IssueCode, string>>
> = {
	name: {
		too_small: "Enter your organization's name.",
		too_big: "Use 100 characters or fewer.",
	},
	handle: {
		too_small: "Use at least 3 characters.",
		too_big: "Use 40 characters or fewer.",
		invalid_format:
			"Use lowercase letters, numbers and hyphens, without a hyphen at the start or end.",
	},
};

const zCreateOrganizationForm = z
	.object({ name: z.string().trim(), handle: z.string().trim() })
	.pipe(zCreateOrganizationBootstrapRequest);

export function readCreateOrganizationForm(
	formData: FormData,
): CreateOrganizationBootstrapRequest {
	return {
		name: String(formData.get("name") ?? ""),
		handle: String(formData.get("handle") ?? ""),
	};
}

export function validateCreateOrganization(
	values: CreateOrganizationBootstrapRequest,
):
	| { data: CreateOrganizationBootstrapRequest; fieldErrors?: undefined }
	| { data?: undefined; fieldErrors: CreateOrganizationFieldErrors } {
	const result = zCreateOrganizationForm.safeParse(values, {
		error: (issue) =>
			FIELD_MESSAGES[issue.path?.[0] as CreateOrganizationField]?.[issue.code],
	});
	if (result.success) return { data: result.data };

	const { fieldErrors } = z.flattenError(result.error);
	return {
		fieldErrors: {
			name: fieldErrors.name?.[0],
			handle: fieldErrors.handle?.[0],
		},
	};
}
