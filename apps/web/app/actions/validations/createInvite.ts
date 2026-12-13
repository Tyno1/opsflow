import type { Role } from "@repo/dtos";
import { z } from "zod";

export const INVITABLE_ROLES = [
	"ADMIN",
	"SPECIALIST",
	"REQUESTER",
] as const satisfies Role[];

export type CreateInviteValues = { email: string; role: string };
export type CreateInviteField = keyof CreateInviteValues;
export type CreateInviteFieldErrors = Partial<
	Record<CreateInviteField, string>
>;

const zCreateInviteForm = z.object({
	email: z
		.string()
		.trim()
		.toLowerCase()
		.pipe(z.email({ error: "Enter a valid email address." })),
	role: z.enum(INVITABLE_ROLES, { error: "Choose a role." }),
});

export type CreateInviteInput = z.infer<typeof zCreateInviteForm>;

export function readCreateInviteForm(formData: FormData): CreateInviteValues {
	return {
		email: String(formData.get("email") ?? ""),
		role: String(formData.get("role") ?? ""),
	};
}

export function validateCreateInvite(
	values: CreateInviteValues,
):
	| { data: CreateInviteInput; fieldErrors?: undefined }
	| { data?: undefined; fieldErrors: CreateInviteFieldErrors } {
	const result = zCreateInviteForm.safeParse(values);
	if (result.success) return { data: result.data };

	const { fieldErrors } = z.flattenError(result.error);
	return {
		fieldErrors: {
			email: fieldErrors.email?.[0],
			role: fieldErrors.role?.[0],
		},
	};
}
