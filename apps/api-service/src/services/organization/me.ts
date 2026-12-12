import { organizationPublicSelect } from "@/db/public-selects.js";
import prisma from "@/helpers/prisma-client.js";
import type { Actor } from "@/middleware/requireMember.js";

export async function getMemberOrganization(actor: Actor) {
	return prisma.organization.findUniqueOrThrow({
		where: { id: actor.organizationId },
		select: organizationPublicSelect,
	});
}
