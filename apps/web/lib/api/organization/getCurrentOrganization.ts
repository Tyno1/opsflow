import { getOrganizationsMe } from "@repo/dtos/sdk";
import { cache } from "react";
import { api } from "@/lib/api/client";

export const getCurrentOrganization = cache(async () => {
	const { data } = await getOrganizationsMe({ client: api });
	return data;
});
