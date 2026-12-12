import { describe, expect, it } from "vitest";
import prisma from "@/helpers/prisma-client.js";
import { api, bearer, createMember, createOrganization } from "./helpers.js";

async function onboardingUser(email: string) {
	return createMember(null, email, null, "PENDING_ONBOARDING");
}

describe("POST /v1/organizations/bootstrap", () => {
	it("creates the organization and makes the caller its ACTIVE OWNER", async () => {
		const who = await onboardingUser("founder@ers.com");

		const res = await api
			.post("/v1/organizations/bootstrap")
			.set("Authorization", bearer(who))
			.send({ name: "ERS Ltd", handle: "ers" });

		expect(res.status).toBe(201);
		expect(res.body.user).toMatchObject({ role: "OWNER", status: "ACTIVE" });
		expect(res.body.organization).toMatchObject({
			name: "ERS Ltd",
			handle: "ers",
		});

		const domain = await prisma.organizationDomain.findFirstOrThrow();
		expect(domain).toMatchObject({ domain: "ers.com", verified: false });
	});

	it("does not register a free email provider's domain", async () => {
		const who = await onboardingUser("someone@gmail.com");

		const res = await api
			.post("/v1/organizations/bootstrap")
			.set("Authorization", bearer(who))
			.send({ name: "Side project", handle: "side-project" });

		expect(res.status).toBe(201);
		expect(await prisma.organizationDomain.count()).toBe(0);
	});

	it.each(["ab", "Acme", "-acme", "a_b"])(
		"rejects the invalid handle %s",
		async (handle) => {
			const who = await onboardingUser("founder@ers.com");

			const res = await api
				.post("/v1/organizations/bootstrap")
				.set("Authorization", bearer(who))
				.send({ name: "ERS", handle });

			expect(res.status).toBe(400);
		},
	);

	it("rejects a handle that is taken", async () => {
		await createOrganization("ers");
		const who = await onboardingUser("founder@other.com");

		const res = await api
			.post("/v1/organizations/bootstrap")
			.set("Authorization", bearer(who))
			.send({ name: "ERS", handle: "ers" });

		expect(res.status).toBe(409);
		expect(res.body.code).toBe("HANDLE_TAKEN");
	});

	it("lets a second organization use the same unverified company domain", async () => {
		const first = await onboardingUser("a@ers.com");
		const second = await onboardingUser("b@ers.com");

		await api
			.post("/v1/organizations/bootstrap")
			.set("Authorization", bearer(first))
			.send({ name: "ERS", handle: "ers" });
		const res = await api
			.post("/v1/organizations/bootstrap")
			.set("Authorization", bearer(second))
			.send({ name: "ERS again", handle: "ers-two" });

		expect(res.status).toBe(201);
		expect(
			await prisma.organizationDomain.count({
				where: { domain: "ers.com", verified: false },
			}),
		).toBe(2);
	});

	it("rejects a company domain another organization has verified", async () => {
		const ers = await createOrganization("ers");
		await prisma.organizationDomain.create({
			data: {
				organizationId: ers.id,
				domain: "ers.com",
				verified: true,
				verifiedAt: new Date(),
				verificationToken: "token",
			},
		});
		const who = await onboardingUser("b@ers.com");

		const res = await api
			.post("/v1/organizations/bootstrap")
			.set("Authorization", bearer(who))
			.send({ name: "ERS again", handle: "ers-two" });

		expect(res.status).toBe(409);
		expect(res.body.code).toBe("DOMAIN_CLAIMED");
		expect(await prisma.organization.count()).toBe(1);
	});

	it("cannot verify a domain that another organization has verified", async () => {
		const [ers, other] = await Promise.all([
			createOrganization("ers"),
			createOrganization("other"),
		]);
		const verifiedDomain = (organizationId: string) =>
			prisma.organizationDomain.create({
				data: {
					organizationId,
					domain: "ers.com",
					verified: true,
					verificationToken: "token",
				},
			});

		await verifiedDomain(ers.id);
		await expect(verifiedDomain(other.id)).rejects.toMatchObject({
			code: "P2002",
		});
	});

	it("refuses someone who already belongs to an organization", async () => {
		const acme = await createOrganization("acme");
		const who = await createMember(acme.id, "owner@acme.com", "OWNER");

		const res = await api
			.post("/v1/organizations/bootstrap")
			.set("Authorization", bearer(who))
			.send({ name: "Another", handle: "another" });

		expect(res.status).toBe(403);
	});
});
