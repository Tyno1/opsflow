import {
	zPostAuthSessionBody,
	zPostAuthSessionResponse,
} from "@repo/dtos/validation";
import type { Request, Response } from "express";
import { provisionAuthSession } from "@/services/auth/provision.js";
import { apiError } from "@/utils/apiError.js";
import { sendJson } from "@/utils/sendJson.js";

export async function validateSession(req: Request, res: Response) {
	if (!req.auth) {
		throw apiError(401, "Unauthorized, bearer token is required");
	}

	const body = zPostAuthSessionBody.parse(req.body ?? {});
	const { statusCode, ...session } = await provisionAuthSession(req.auth, body);

	sendJson(res, statusCode, zPostAuthSessionResponse, session);
}
