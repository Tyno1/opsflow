import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { InviteDialog } from "./InviteDialog";

const action = vi.hoisted(() => vi.fn());

vi.mock("@/app/actions/createInviteAction", () => ({
	createInviteServerAction: action,
}));

afterEach(() => {
	cleanup();
	action.mockReset();
});

async function openDialog() {
	const user = userEvent.setup();
	render(<InviteDialog />);
	await user.click(screen.getByRole("button", { name: "Invite teammate" }));
	return { user, dialog: await screen.findByRole("dialog") };
}

describe("InviteDialog", () => {
	it("offers every role except Owner, with Requester selected", async () => {
		await openDialog();

		expect(screen.getByRole("radio", { name: /Requester/ })).toBeChecked();
		expect(screen.getByRole("radio", { name: /Admin/ })).toBeInTheDocument();
		expect(
			screen.getByRole("radio", { name: /Specialist/ }),
		).toBeInTheDocument();
		expect(
			screen.queryByRole("radio", { name: /Owner/ }),
		).not.toBeInTheDocument();
	});

	it("shows the server's field error and keeps what was typed", async () => {
		action.mockResolvedValueOnce({
			values: { email: "sam@acme.com", role: "ADMIN" },
			fieldErrors: { email: "This email already has a pending invite." },
		});
		const { user } = await openDialog();

		await user.type(screen.getByLabelText(/Email/), "sam@acme.com");
		await user.click(screen.getByRole("radio", { name: /Admin/ }));
		await user.click(screen.getByRole("button", { name: "Create invite" }));

		expect(
			await screen.findByText("This email already has a pending invite."),
		).toBeInTheDocument();
		expect(screen.getByLabelText(/Email/)).toHaveValue("sam@acme.com");
		expect(screen.getByRole("radio", { name: /Admin/ })).toBeChecked();
	});

	it("shows the message to send once the invite is created, and closes on Done", async () => {
		action.mockResolvedValueOnce({
			values: { email: "sam@acme.com", role: "REQUESTER" },
			created: {
				email: "sam@acme.com",
				message: "You've been invited",
				emailStatus: "SENT",
			},
		});
		const { user } = await openDialog();

		await user.type(screen.getByLabelText(/Email/), "sam@acme.com");
		await user.click(screen.getByRole("button", { name: "Create invite" }));

		expect(await screen.findByText("You've been invited")).toBeInTheDocument();
		expect(screen.getByText(/We've emailed an invite to/)).toBeInTheDocument();
		expect(
			screen.getByRole("button", { name: "Copy message" }),
		).toBeInTheDocument();

		await user.click(screen.getByRole("button", { name: "Done" }));
		await vi.waitFor(() =>
			expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
		);
	});

	it("says so when the invite email couldn't be sent", async () => {
		action.mockResolvedValueOnce({
			values: { email: "sam@acme.com", role: "REQUESTER" },
			created: {
				email: "sam@acme.com",
				message: "You've been invited",
				emailStatus: "FAILED",
			},
		});
		const { user } = await openDialog();

		await user.type(screen.getByLabelText(/Email/), "sam@acme.com");
		await user.click(screen.getByRole("button", { name: "Create invite" }));

		expect(await screen.findByRole("alert")).toHaveTextContent(
			"we couldn't email it",
		);
		expect(
			screen.getByRole("button", { name: "Copy message" }),
		).toBeInTheDocument();
	});
});
