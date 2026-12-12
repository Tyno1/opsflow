"use client";

import { MButton, MInput } from "@repo/ui/components/atoms";
import { type FocusEvent, useActionState, useState } from "react";
import {
	type CreateOrganizationState,
	createOrganizationServerAction,
} from "@/app/actions/createOrganizationAction";
import {
	type CreateOrganizationField,
	type CreateOrganizationFieldErrors,
	readCreateOrganizationForm,
	validateCreateOrganization,
} from "@/app/actions/validations/createOrganization";

const initialState: CreateOrganizationState = {
	values: { name: "", handle: "" },
};

export function OnboardingForm() {
	const [state, formAction, pending] = useActionState(
		createOrganizationServerAction,
		initialState,
	);
	const [edited, setEdited] = useState<{
		after: CreateOrganizationState;
		errors: CreateOrganizationFieldErrors;
	}>({ after: initialState, errors: {} });
	const errors =
		edited.after === state ? edited.errors : (state.fieldErrors ?? {});

	function handleBlur(event: FocusEvent<HTMLInputElement>) {
		const { form, name } = event.currentTarget;
		if (!form) return;
		const field = name as CreateOrganizationField;
		const { fieldErrors } = validateCreateOrganization(
			readCreateOrganizationForm(new FormData(form)),
		);
		setEdited({
			after: state,
			errors: { ...errors, [field]: fieldErrors?.[field] },
		});
	}

	return (
		<form action={formAction} noValidate className="grid gap-4">
			{state.formError ? (
				<p role="alert" className="m-0 text-sm text-destructive">
					{state.formError}
				</p>
			) : null}
			<MInput
				label="Organization name"
				name="name"
				required
				autoComplete="organization"
				defaultValue={state.values.name}
				error={errors.name}
				onBlur={handleBlur}
			/>
			<MInput
				label="Handle"
				name="handle"
				required
				description="Lowercase letters, numbers and hyphens, e.g. acme-ltd."
				autoCapitalize="none"
				autoCorrect="off"
				autoComplete="off"
				spellCheck={false}
				defaultValue={state.values.handle}
				error={errors.handle}
				onBlur={handleBlur}
			/>
			<MButton type="submit" loading={pending}>
				Create organization
			</MButton>
		</form>
	);
}
