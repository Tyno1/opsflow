import type { GetUsersData } from "@repo/dtos";
import { getUsers } from "@repo/dtos/sdk";
import { cache } from "react";
import { api } from "@/lib/api/client";

export const listUsers = cache(async (query?: GetUsersData["query"]) => {
	const { data } = await getUsers({ client: api, query });
	return data;
});
