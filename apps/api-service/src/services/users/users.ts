import type { zGetUsersQuery } from "@repo/dtos/validation";
import type { z } from "zod";
import { userPublicSelect } from "@/db/public-selects.js";
import type { Prisma } from "@/generated/prisma/client.js";
import prisma from "@/helpers/prisma-client.js";
import type { Actor } from "@/middleware/requireMember.js";

type ListUsersFilters = z.output<typeof zGetUsersQuery>;

export async function listOrganizationUsers(
	actor: Actor,
	{ offset, limit, name, email, role, status }: ListUsersFilters,
) {
	const where: Prisma.UserWhereInput = {
		organizationId: actor.organizationId,
		role,
		status,
		name: name ? { contains: name, mode: "insensitive" } : undefined,
		email: email ? { contains: email, mode: "insensitive" } : undefined,
	};

	const [users, total] = await prisma.$transaction([
		prisma.user.findMany({
			where,
			select: userPublicSelect,
			orderBy: [{ name: "asc" }, { id: "asc" }],
			skip: offset,
			take: limit,
		}),
		prisma.user.count({ where }),
	]);

	return { data: users, offset, limit, total };
}
