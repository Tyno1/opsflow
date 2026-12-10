import { describe, expect, it } from "vitest";
import prisma from "@/helpers/prisma-client.js";
import {
	api,
	bearer,
	createInvite,
	createMember,
	createOrganization,
	identity,
} from "./helpers.js";

describe("POST /v1/auth/session", () => {
	it("rejects a request without a bearer token", async () => {
		const res = await api.post("/v1/auth/session");
		expect(res.status).toBe(401);
	});

	it("creates a new identity as PENDING_ONBOARDING with no organization", async () => {
		const who = identity("new@ers.com");
		const res = await api
			.post("/v1/auth/session")
			.set("Authorization", bearer(who));

		expect(res.status).toBe(201);
		expect(res.body.needsOnboarding).toBe(true);
		expect(res.body.organization).toBeNull();
		expect(res.body.user).toMatchObject({
			status: "PENDING_ONBOARDING",
			role: null,
			organizationId: null,
		});

		const again = await api
			.post("/v1/auth/session")
			.set("Authorization", bearer(who));
		expect(again.status).toBe(200);
		expect(again.body.user.id).toBe(res.body.user.id);
	});

	it("joins the inviting organization with the invited role", async () => {
		const acme = await createOrganization("acme");
		const invite = await createInvite(acme.id, "jane@acme.com", "SPECIALIST");

		const res = await api
			.post("/v1/auth/session")
			.set("Authorization", bearer(identity("jane@acme.com")));

		expect(res.status).toBe(201);
		expect(res.body.user).toMatchObject({
			status: "ACTIVE",
			role: "SPECIALIST",
			organizationId: acme.id,
		});
		expect(res.body.organization.handle).toBe("acme");
		const stored = await prisma.invite.findUniqueOrThrow({
			where: { id: invite.id },
		});
		expect(stored.status).toBe("ACCEPTED");
	});

	it("matches invites regardless of email case", async () => {
		const acme = await createOrganization("acme");
		await createInvite(acme.id, "Jane@ACME.com", "REQUESTER");

		const res = await api
			.post("/v1/auth/session")
			.set("Authorization", bearer(identity("jane@acme.com")));

		expect(res.body.user.organizationId).toBe(acme.id);
	});

	it("ignores expired invites", async () => {
		const acme = await createOrganization("acme");
		await createInvite(acme.id, "late@acme.com", "REQUESTER", -1);

		const res = await api
			.post("/v1/auth/session")
			.set("Authorization", bearer(identity("late@acme.com")));

		expect(res.body.user.status).toBe("PENDING_ONBOARDING");
	});

	it("applies an invite to someone who signed up before being invited", async () => {
		const who = await createMember(
			null,
			"early@acme.com",
			null,
			"PENDING_ONBOARDING",
		);
		const acme = await createOrganization("acme");
		await createInvite(acme.id, "early@acme.com", "ADMIN");

		const res = await api
			.post("/v1/auth/session")
			.set("Authorization", bearer(who));

		expect(res.status).toBe(200);
		expect(res.body.needsOnboarding).toBe(false);
		expect(res.body.user).toMatchObject({
			status: "ACTIVE",
			role: "ADMIN",
			organizationId: acme.id,
		});
	});

	it("refuses a deactivated account", async () => {
		const acme = await createOrganization("acme");
		const who = await createMember(
			acme.id,
			"gone@acme.com",
			"REQUESTER",
			"DEACTIVATED",
		);

		const res = await api
			.post("/v1/auth/session")
			.set("Authorization", bearer(who));

		expect(res.status).toBe(403);
		expect(res.body.code).toBe("ACCOUNT_DEACTIVATED");
	});

	it("handles two simultaneous first sign-ins for the same identity", async () => {
		const acme = await createOrganization("acme");
		await createInvite(acme.id, "twice@acme.com", "REQUESTER");
		const who = identity("twice@acme.com");

		const [a, b] = await Promise.all([
			api.post("/v1/auth/session").set("Authorization", bearer(who)),
			api.post("/v1/auth/session").set("Authorization", bearer(who)),
		]);

		expect([a.status, b.status].sort()).toEqual([200, 201]);
		expect(a.body.user.id).toBe(b.body.user.id);
		expect(await prisma.user.count()).toBe(1);
	});
});
