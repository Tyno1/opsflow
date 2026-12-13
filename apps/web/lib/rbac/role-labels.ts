import type { Role } from "@repo/dtos";

export const ROLE_LABELS: Record<Role, string> = {
	OWNER: "Owner",
	ADMIN: "Admin",
	SPECIALIST: "Specialist",
	REQUESTER: "Requester",
};
