import { describe, expect, it } from "vitest";
import { api, bearer, createMember, createOrganization } from "./helpers.js";

describe("GET /v1/organizations/me", () => {
	it("returns the caller's organization", async () => {
		const acme = await createOrganization("acme");
		const who = await createMember(acme.id, "ada@acme.com", "REQUESTER");

		const res = await api
			.get("/v1/organizations/me")
			.set("Authorization", bearer(who));

		expect(res.status).toBe(200);
		expect(res.body).toMatchObject({ id: acme.id, handle: "acme" });
	});

	it("refuses a user who has not created an organization yet", async () => {
		const who = await createMember(
			null,
			"new@ers.com",
			null,
			"PENDING_ONBOARDING",
		);

		const res = await api
			.get("/v1/organizations/me")
			.set("Authorization", bearer(who));

		expect(res.status).toBe(403);
	});

	it("refuses a deactivated member", async () => {
		const acme = await createOrganization("acme");
		const who = await createMember(
			acme.id,
			"gone@acme.com",
			"REQUESTER",
			"DEACTIVATED",
		);

		const res = await api
			.get("/v1/organizations/me")
			.set("Authorization", bearer(who));

		expect(res.status).toBe(403);
	});
});
