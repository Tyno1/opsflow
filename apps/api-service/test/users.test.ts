import { describe, expect, it } from "vitest";
import prisma from "@/helpers/prisma-client.js";
import { api, bearer, createMember, createOrganization } from "./helpers.js";

describe("GET /users", () => {
	it("lists the caller's organization only, sorted by name", async () => {
		const acme = await createOrganization("acme");
		const globex = await createOrganization("globex");
		const admin = await createMember(acme.id, "admin@acme.com", "ADMIN");
		await createMember(acme.id, "zoe@acme.com", "REQUESTER");
		await createMember(acme.id, "bea@acme.com", "SPECIALIST");
		await createMember(globex.id, "other@globex.com", "OWNER");

		const res = await api.get("/v1/users").set("Authorization", bearer(admin));

		expect(res.status).toBe(200);
		expect(res.body).toMatchObject({ offset: 0, limit: 20, total: 3 });
		expect(res.body.data.map((user: { email: string }) => user.email)).toEqual([
			"admin@acme.com",
			"bea@acme.com",
			"zoe@acme.com",
		]);
	});

	it("skips rows by offset", async () => {
		const acme = await createOrganization("acme");
		const owner = await createMember(acme.id, "a-owner@acme.com", "OWNER");
		await createMember(acme.id, "b@acme.com", "REQUESTER");
		await createMember(acme.id, "c@acme.com", "REQUESTER");

		const res = await api
			.get("/v1/users?offset=2&limit=2")
			.set("Authorization", bearer(owner));

		expect(res.status).toBe(200);
		expect(res.body).toMatchObject({ offset: 2, limit: 2, total: 3 });
		expect(res.body.data).toHaveLength(1);
		expect(res.body.data[0].email).toBe("c@acme.com");
	});

	it("filters by role, status and a case-insensitive email search", async () => {
		const acme = await createOrganization("acme");
		const admin = await createMember(acme.id, "admin@acme.com", "ADMIN");
		await createMember(acme.id, "sam.jones@acme.com", "SPECIALIST");
		await createMember(
			acme.id,
			"sam.gone@acme.com",
			"SPECIALIST",
			"DEACTIVATED",
		);
		await createMember(acme.id, "pat@acme.com", "REQUESTER");

		const res = await api
			.get("/v1/users?email=SAM&role=SPECIALIST&status=ACTIVE")
			.set("Authorization", bearer(admin));

		expect(res.status).toBe(200);
		expect(res.body.total).toBe(1);
		expect(res.body.data[0].email).toBe("sam.jones@acme.com");
	});

	it("searches the name and the email separately", async () => {
		const acme = await createOrganization("acme");
		const admin = await createMember(acme.id, "admin@acme.com", "ADMIN");
		await createMember(acme.id, "sam@acme.com", "REQUESTER");
		await createMember(acme.id, "pat@acme.com", "REQUESTER");
		await prisma.user.update({
			where: {
				organizationId_email: {
					organizationId: acme.id,
					email: "sam@acme.com",
				},
			},
			data: { name: "Pat Lee" },
		});
		await prisma.user.update({
			where: {
				organizationId_email: {
					organizationId: acme.id,
					email: "pat@acme.com",
				},
			},
			data: { name: "Sam Hill" },
		});

		const emailsFor = async (query: string) => {
			const res = await api
				.get(`/v1/users?${query}`)
				.set("Authorization", bearer(admin));
			expect(res.status).toBe(200);
			return res.body.data.map((user: { email: string }) => user.email);
		};

		expect(await emailsFor("name=pat")).toEqual(["sam@acme.com"]);
		expect(await emailsFor("email=pat")).toEqual(["pat@acme.com"]);
		expect(await emailsFor("name=sam&email=sam")).toEqual([]);
	});

	it("refuses specialists and requesters", async () => {
		const acme = await createOrganization("acme");
		const specialist = await createMember(acme.id, "s@acme.com", "SPECIALIST");
		const requester = await createMember(acme.id, "r@acme.com", "REQUESTER");

		for (const who of [specialist, requester]) {
			const res = await api.get("/v1/users").set("Authorization", bearer(who));
			expect(res.status).toBe(403);
		}
	});

	it("refuses a deactivated admin", async () => {
		const acme = await createOrganization("acme");
		const admin = await createMember(
			acme.id,
			"admin@acme.com",
			"ADMIN",
			"DEACTIVATED",
		);

		const res = await api.get("/v1/users").set("Authorization", bearer(admin));

		expect(res.status).toBe(403);
	});

	it.each([
		"offset=-1",
		"offset=1.5",
		"page=2",
		"q=sam",
		"name=",
		"limit=101",
		"limit=abc",
		"role=KING",
		"status=PENDING_ONBOARDING",
		"unknown=1",
	])("rejects the invalid query %s", async (query) => {
		const acme = await createOrganization("acme");
		const admin = await createMember(acme.id, "admin@acme.com", "ADMIN");

		const res = await api
			.get(`/v1/users?${query}`)
			.set("Authorization", bearer(admin));

		expect(res.status).toBe(400);
	});
});
