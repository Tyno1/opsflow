import { describe, expect, it } from "vitest";
import { validateCreateInvite } from "@/app/actions/validations/createInvite";
import { buildInviteMessage } from "./invite-message";

describe("validateCreateInvite", () => {
	it("trims and lowercases the email", () => {
		expect(
			validateCreateInvite({ email: "  Sam@Acme.COM ", role: "ADMIN" }).data,
		).toEqual({ email: "sam@acme.com", role: "ADMIN" });
	});

	it("rejects a bad email and the Owner role", () => {
		expect(
			validateCreateInvite({ email: "sam", role: "OWNER" }).fieldErrors,
		).toEqual({
			email: "Enter a valid email address.",
			role: "Choose a role.",
		});
	});
});

describe("buildInviteMessage", () => {
	it("names the organization, role, email, sign-in link and expiry date", () => {
		const message = buildInviteMessage(
			{
				email: "sam@acme.com",
				role: "SPECIALIST",
				expiresAt: "2026-12-20T10:00:00.000Z",
			},
			"Acme Ltd",
		);

		expect(message).toContain("join Acme Ltd on Opsflow as Specialist");
		expect(message).toMatch(/\/auth\/sign-in using sam@acme\.com/);
		expect(message).toContain("expires on 20 December 2026");
	});
});
