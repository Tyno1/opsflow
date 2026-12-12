import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OnboardingForm } from "./OnboardingForm";

const action = vi.hoisted(() => vi.fn());

vi.mock("@/app/actions/createOrganisationAction", () => ({
	createOrganisationServerAction: action,
}));

afterEach(() => {
	cleanup();
	action.mockReset();
});

const HANDLE_RULE =
	"Use lowercase letters, numbers and hyphens, without a hyphen at the start or end.";

function setup() {
	const user = userEvent.setup();
	render(<OnboardingForm />);
	return {
		user,
		name: screen.getByLabelText(/Organization name/),
		handle: screen.getByLabelText(/Handle/),
		submit: screen.getByRole("button", { name: "Create organization" }),
	};
}

describe("OnboardingForm", () => {
	it("shows a field's message when the user leaves it, and clears it once fixed", async () => {
		const { user, handle } = setup();

		await user.type(handle, "-Acme-");
		await user.tab();
		expect(screen.getByText(HANDLE_RULE)).toBeInTheDocument();
		expect(handle).toHaveAttribute("aria-invalid", "true");

		await user.clear(handle);
		await user.type(handle, "acme");
		await user.tab();
		expect(screen.queryByText(HANDLE_RULE)).not.toBeInTheDocument();
	});

	it("only marks the field that was left, not ones not reached yet", async () => {
		const { user, name } = setup();

		await user.click(name);
		await user.type(name, "Acme Ltd");
		await user.tab();

		expect(
			screen.queryByText("Use at least 3 characters."),
		).not.toBeInTheDocument();
	});

	it("shows the server's error after submit, and drops it once the field is fixed", async () => {
		action.mockResolvedValueOnce({
			values: { name: "Acme Ltd", handle: "acme" },
			fieldErrors: { handle: "That handle is taken. Try another." },
		});
		const { user, name, handle, submit } = setup();

		await user.type(name, "Acme Ltd");
		await user.type(handle, "acme");
		await user.click(submit);

		expect(
			await screen.findByText("That handle is taken. Try another."),
		).toBeInTheDocument();
		expect(handle).toHaveValue("acme");

		await user.clear(handle);
		await user.type(handle, "acme-ltd");
		await user.tab();
		expect(
			screen.queryByText("That handle is taken. Try another."),
		).not.toBeInTheDocument();
	});

	it("shows a form-level error from the server", async () => {
		action.mockResolvedValueOnce({
			values: { name: "Acme Ltd", handle: "acme" },
			formError: "We couldn't create your organization. Please try again.",
		});
		const { user, name, handle, submit } = setup();

		await user.type(name, "Acme Ltd");
		await user.type(handle, "acme");
		await user.click(submit);

		expect(await screen.findByRole("alert")).toHaveTextContent(
			"We couldn't create your organization",
		);
	});
});
