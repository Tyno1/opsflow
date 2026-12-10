import {
	zPostOrganizationsBootstrapBody,
	zPostOrganizationsBootstrapResponse,
} from "@repo/dtos/validation";
import type { Request, Response } from "express";
import { getVerifiedClaims } from "@/middleware/authenticate.js";
import { completeOrganizationBootstrap } from "@/services/organization/bootstrap.js";
import { sendJson } from "@/utils/sendJson.js";

export async function bootstrapOrganization(req: Request, res: Response) {
	const body = zPostOrganizationsBootstrapBody.parse(req.body);
	const { statusCode, ...session } = await completeOrganizationBootstrap(
		getVerifiedClaims(req),
		body,
	);

	sendJson(res, statusCode, zPostOrganizationsBootstrapResponse, session);
}
