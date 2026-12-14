import { beforeEach, describe, expect, it, vi } from "vitest";
import prisma from "@/helpers/prisma-client.js";
import { sendEmail } from "@/services/emailSender/brevo.js";
import {
	api,
	bearer,
	createInvite,
	createMember,
	createOrganization,
} from "./helpers.js";

const sendEmailMock = vi.mocked(sendEmail);

beforeEach(() => {
	sendEmailMock.mockReset();
	sendEmailMock.mockResolvedValue({ messageId: "brevo-message-1" });
});

describe("organization invites", () => {
	it("emails the invitee once the invite is created", async () => {
		const acme = await createOrganization("acme");
		const admin = await createMember(acme.id, "admin@acme.com", "ADMIN");

		const res = await api
			.post("/v1/organizations/invites")
			.set("Authorization", bearer(admin))
			.send({ email: "sam@acme.com", role: "SPECIALIST" });

		expect(res.status).toBe(201);
		expect(sendEmailMock).toHaveBeenCalledOnce();
		const [email] = sendEmailMock.mock.calls[0] ?? [];
		expect(email?.to).toEqual({ email: "sam@acme.com" });
		expect(email?.subject).toContain(acme.name);
		expect(email?.text).toContain("as Specialist");
		expect(email?.text).toContain("/auth/sign-in");
	});

	it("still creates the invite when the email fails to send", async () => {
		sendEmailMock.mockRejectedValueOnce(new Error("Brevo is down"));
		const acme = await createOrganization("acme");
		const admin = await createMember(acme.id, "admin@acme.com", "ADMIN");

		const res = await api
			.post("/v1/organizations/invites")
			.set("Authorization", bearer(admin))
			.send({ email: "sam@acme.com", role: "REQUESTER" });

		expect(res.status).toBe(201);
		expect(res.body).toMatchObject({
			email: "sam@acme.com",
			status: "PENDING",
			emailStatus: "FAILED",
		});
	});

	it("doesn't email when the invite is refused", async () => {
		const acme = await createOrganization("acme");
		const admin = await createMember(acme.id, "admin@acme.com", "ADMIN");

		const res = await api
			.post("/v1/organizations/invites")
			.set("Authorization", bearer(admin))
			.send({ email: "boss@acme.com", role: "OWNER" });

		expect(res.status).toBe(403);
		expect(sendEmailMock).not.toHaveBeenCalled();
	});

	it("lets an OWNER or ADMIN invite, storing the email in lowercase", async () => {
		const acme = await createOrganization("acme");
		const admin = await createMember(acme.id, "admin@acme.com", "ADMIN");

		const res = await api
			.post("/v1/organizations/invites")
			.set("Authorization", bearer(admin))
			.send({ email: "New.Person@Acme.com", role: "SPECIALIST" });

		expect(res.status).toBe(201);
		expect(res.body).toMatchObject({
			email: "new.person@acme.com",
			role: "SPECIALIST",
			status: "PENDING",
			organizationId: acme.id,
			emailStatus: "SENT",
		});
		const stored = await prisma.invite.findUniqueOrThrow({
			where: { id: res.body.id },
		});
		expect(stored.emailMessageId).toBe("brevo-message-1");
	});

	it.each([
		["a SPECIALIST", "SPECIALIST", "ACTIVE"],
		["a REQUESTER", "REQUESTER", "ACTIVE"],
		["a deactivated ADMIN", "ADMIN", "DEACTIVATED"],
	] as const)("refuses %s", async (_label, role, status) => {
		const acme = await createOrganization("acme");
		const who = await createMember(acme.id, "x@acme.com", role, status);

		const res = await api
			.post("/v1/organizations/invites")
			.set("Authorization", bearer(who))
			.send({ email: "y@acme.com", role: "REQUESTER" });

		expect(res.status).toBe(403);
	});

	it("refuses a user who is still onboarding", async () => {
		const who = await createMember(
			null,
			"new@ers.com",
			null,
			"PENDING_ONBOARDING",
		);

		const res = await api
			.get("/v1/organizations/invites")
			.set("Authorization", bearer(who));

		expect(res.status).toBe(403);
	});

	it("never grants OWNER by invite", async () => {
		const acme = await createOrganization("acme");
		const owner = await createMember(acme.id, "owner@acme.com", "OWNER");

		const res = await api
			.post("/v1/organizations/invites")
			.set("Authorization", bearer(owner))
			.send({ email: "y@acme.com", role: "OWNER" });

		expect(res.status).toBe(403);
		expect(res.body.code).toBe("ROLE_NOT_INVITABLE");
	});

	it("refuses a duplicate pending invite, whatever the email case", async () => {
		const acme = await createOrganization("acme");
		const owner = await createMember(acme.id, "owner@acme.com", "OWNER");
		await createInvite(acme.id, "dup@acme.com", "REQUESTER");

		const res = await api
			.post("/v1/organizations/invites")
			.set("Authorization", bearer(owner))
			.send({ email: "DUP@acme.com", role: "REQUESTER" });

		expect(res.status).toBe(409);
	});

	it("revokes a pending invite, and refuses to revoke an accepted one", async () => {
		const acme = await createOrganization("acme");
		const owner = await createMember(acme.id, "owner@acme.com", "OWNER");
		const pending = await createInvite(acme.id, "p@acme.com", "REQUESTER");

		const revoked = await api
			.delete(`/v1/organizations/invites/${pending.id}`)
			.set("Authorization", bearer(owner));
		expect(revoked.status).toBe(204);

		const accepted = await createInvite(
			acme.id,
			"joined@acme.com",
			"REQUESTER",
		);
		await api
			.post("/v1/auth/session")
			.set(
				"Authorization",
				bearer({ oid: "joined-oid", email: "joined@acme.com", name: "J" }),
			);
		const res = await api
			.delete(`/v1/organizations/invites/${accepted.id}`)
			.set("Authorization", bearer(owner));
		expect(res.status).toBe(409);
	});
});

describe("resending an invite", () => {
	it("emails a pending invite again and resets its expiry", async () => {
		const acme = await createOrganization("acme");
		const owner = await createMember(acme.id, "owner@acme.com", "OWNER");
		const invite = await createInvite(acme.id, "sam@acme.com", "REQUESTER", 1);

		const res = await api
			.post(`/v1/organizations/invites/${invite.id}/resend`)
			.set("Authorization", bearer(owner));

		expect(res.status).toBe(200);
		expect(res.body.emailStatus).toBe("SENT");
		expect(sendEmailMock).toHaveBeenCalledOnce();
		const daysLeft = (Date.parse(res.body.expiresAt) - Date.now()) / 86_400_000;
		expect(daysLeft).toBeGreaterThan(6.9);
	});

	it("records FAILED when the send fails", async () => {
		sendEmailMock.mockRejectedValueOnce(new Error("Brevo is down"));
		const acme = await createOrganization("acme");
		const owner = await createMember(acme.id, "owner@acme.com", "OWNER");
		const invite = await createInvite(acme.id, "sam@acme.com", "REQUESTER");

		const res = await api
			.post(`/v1/organizations/invites/${invite.id}/resend`)
			.set("Authorization", bearer(owner));

		expect(res.status).toBe(200);
		expect(res.body.emailStatus).toBe("FAILED");
	});

	it("refuses an expired or revoked invite", async () => {
		const acme = await createOrganization("acme");
		const owner = await createMember(acme.id, "owner@acme.com", "OWNER");
		const expired = await createInvite(
			acme.id,
			"old@acme.com",
			"REQUESTER",
			-1,
		);
		const revoked = await createInvite(acme.id, "gone@acme.com", "REQUESTER");
		await api
			.delete(`/v1/organizations/invites/${revoked.id}`)
			.set("Authorization", bearer(owner));

		for (const invite of [expired, revoked]) {
			const res = await api
				.post(`/v1/organizations/invites/${invite.id}/resend`)
				.set("Authorization", bearer(owner));
			expect(res.status).toBe(409);
			expect(res.body.code).toBe("INVITE_NOT_RESENDABLE");
		}
		expect(sendEmailMock).not.toHaveBeenCalled();
	});

	it("can't resend another organization's invite", async () => {
		const acme = await createOrganization("acme");
		const globex = await createOrganization("globex");
		const acmeInvite = await createInvite(acme.id, "a@acme.com", "REQUESTER");
		const globexAdmin = await createMember(
			globex.id,
			"admin@globex.com",
			"ADMIN",
		);

		const res = await api
			.post(`/v1/organizations/invites/${acmeInvite.id}/resend`)
			.set("Authorization", bearer(globexAdmin));

		expect(res.status).toBe(404);
		expect(sendEmailMock).not.toHaveBeenCalled();
	});
});

describe("listing invites by email status", () => {
	it("finds the pending invites whose email failed, in one request", async () => {
		const acme = await createOrganization("acme");
		const owner = await createMember(acme.id, "owner@acme.com", "OWNER");
		const invite = (email: string) =>
			api
				.post("/v1/organizations/invites")
				.set("Authorization", bearer(owner))
				.send({ email, role: "REQUESTER" });

		await invite("sent@acme.com");
		sendEmailMock.mockRejectedValueOnce(new Error("Brevo is down"));
		await invite("failed@acme.com");

		const res = await api
			.get("/v1/organizations/invites?status=PENDING&emailStatus=FAILED")
			.set("Authorization", bearer(owner));

		expect(res.status).toBe(200);
		expect(res.body.map((i: { email: string }) => i.email)).toEqual([
			"failed@acme.com",
		]);
	});
});

describe("tenant isolation", () => {
	it("an admin of one organization cannot see or revoke another's invites", async () => {
		const acme = await createOrganization("acme");
		const globex = await createOrganization("globex");
		const acmeInvite = await createInvite(acme.id, "a@acme.com", "REQUESTER");
		await createInvite(globex.id, "g@globex.com", "REQUESTER");
		const globexAdmin = await createMember(
			globex.id,
			"admin@globex.com",
			"ADMIN",
		);

		const list = await api
			.get("/v1/organizations/invites")
			.set("Authorization", bearer(globexAdmin));
		expect(list.status).toBe(200);
		expect(list.body.map((i: { email: string }) => i.email)).toEqual([
			"g@globex.com",
		]);

		const revoke = await api
			.delete(`/v1/organizations/invites/${acmeInvite.id}`)
			.set("Authorization", bearer(globexAdmin));
		expect(revoke.status).toBe(404);
	});
});

describe("GET /v1/health", () => {
	it("reports ok when the database is reachable", async () => {
		const res = await api.get("/v1/health");
		expect(res.status).toBe(200);
		expect(res.body).toEqual({ status: "ok" });
	});
});
