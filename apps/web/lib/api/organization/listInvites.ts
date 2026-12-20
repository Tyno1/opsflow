import type { GetOrganizationsInvitesData } from "@repo/dtos";
import { getOrganizationsInvites } from "@repo/dtos/sdk";
import { cache } from "react";
import { api } from "@/lib/api/client";

export const listInvites = cache(
	async (
		status?: NonNullable<GetOrganizationsInvitesData["query"]>["status"],
	) => {
		const { data } = await getOrganizationsInvites({
			client: api,
			query: { status },
		});
		return data;
	},
);
