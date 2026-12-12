import { zGetOrganizationsMeResponse } from "@repo/dtos/validation";
import type { Request, Response } from "express";
import { getAuthorizedMember } from "@/middleware/requireMember.js";
import { getMemberOrganization } from "@/services/organization/me.js";
import { sendJson } from "@/utils/sendJson.js";

export async function getCurrentUserOrganisation(req: Request, res: Response) {
	const organization = await getMemberOrganization(getAuthorizedMember(req));

	sendJson(res, 200, zGetOrganizationsMeResponse, organization);
}
