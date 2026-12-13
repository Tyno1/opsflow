import type { GetOrganizationsInvitesResponse, Invite } from "@repo/dtos";
import { cache } from "react";
import { apiFetch } from "@/lib/api/client";

export const listInvites = cache((status?: Invite["status"]) =>
	apiFetch<GetOrganizationsInvitesResponse>(
		status
			? `/organizations/invites?status=${status}`
			: "/organizations/invites",
	),
);
