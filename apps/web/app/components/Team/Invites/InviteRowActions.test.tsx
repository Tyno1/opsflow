import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { InviteRowActions } from "./InviteRowActions";

const resend = vi.hoisted(() => vi.fn());
const revoke = vi.hoisted(() => vi.fn());

vi.mock("@/app/actions/resendInviteAction", () => ({
	resendInviteServerAction: resend,
}));
vi.mock("@/app/actions/revokeInviteAction", () => ({
	revokeInviteServerAction: revoke,
}));

afterEach(() => {
	cleanup();
	resend.mockReset();
	revoke.mockReset();
});

function setup() {
	const user = userEvent.setup();
	render(<InviteRowActions inviteId="invite-1" email="sam@acme.com" />);
	return {
		user,
		resendButton: screen.getByRole("button", {
			name: "Resend invite to sam@acme.com",
		}),
	};
}

describe("InviteRowActions", () => {
	it("confirms when the invite was emailed again", async () => {
		resend.mockResolvedValueOnce({ emailStatus: "SENT" });
		const { user, resendButton } = setup();

		await user.click(resendButton);

		expect(resend).toHaveBeenCalledWith("invite-1");
		expect(
			await screen.findByText("Invite emailed again."),
		).toBeInTheDocument();
	});

	it("points to the copy message when the email couldn't be sent", async () => {
		resend.mockResolvedValueOnce({ emailStatus: "FAILED" });
		const { user, resendButton } = setup();

		await user.click(resendButton);

		expect(
			await screen.findByText(
				"We couldn't send the email. Copy the message instead.",
			),
		).toBeInTheDocument();
	});

	it("shows the error when revoking fails", async () => {
		revoke.mockResolvedValueOnce({
			error: "This invite has already been accepted.",
		});
		const { user } = setup();

		await user.click(
			screen.getByRole("button", { name: "Revoke invite for sam@acme.com" }),
		);

		expect(
			await screen.findByText("This invite has already been accepted."),
		).toBeInTheDocument();
	});
});
