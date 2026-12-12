import type { GetOrganizationsMeResponse } from "@repo/dtos";
import { cache } from "react";
import { apiFetch } from "@/lib/api/client";

export const getCurrentOrganization = cache(() =>
	apiFetch<GetOrganizationsMeResponse>("/organizations/me"),
);
