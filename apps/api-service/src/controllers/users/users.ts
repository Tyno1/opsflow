import { zGetUsersQuery, zGetUsersResponse } from "@repo/dtos/validation";
import type { Request, Response } from "express";
import { getAuthorizedMember } from "@/middleware/requireMember.js";
import { listOrganizationUsers } from "@/services/users/users.js";
import { sendJson } from "@/utils/sendJson.js";

export async function listUsers(req: Request, res: Response) {
	const query = zGetUsersQuery.parse(req.query);
	const users = await listOrganizationUsers(getAuthorizedMember(req), query);

	sendJson(res, 200, zGetUsersResponse, users);
}
