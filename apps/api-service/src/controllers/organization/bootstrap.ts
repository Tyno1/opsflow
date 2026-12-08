import {
	zPostOrganizationsBootstrapBody,
	zPostOrganizationsBootstrapResponse,
} from "@repo/dtos/validation";
import type { Request, Response } from "express";
import { completeOrganizationBootstrap } from "@/services/organization/bootstrap.js";
import { apiError } from "@/utils/apiError.js";
import { sendJson } from "@/utils/sendJson.js";

export async function bootstrapOrganization(req: Request, res: Response) {
	if (!req.auth) {
		throw apiError(401, "Unauthorized, bearer token is required");
	}

	const body = zPostOrganizationsBootstrapBody.parse(req.body);
	const { statusCode, ...session } = await completeOrganizationBootstrap(
		req.auth,
		body,
	);

	sendJson(res, statusCode, zPostOrganizationsBootstrapResponse, session);
}
