import { zPostAuthSessionResponse } from "@repo/dtos/validation";
import type { Request, Response } from "express";
import { getVerifiedClaims } from "@/middleware/authenticate.js";
import { provisionAuthSession } from "@/services/auth/provision.js";
import { sendJson } from "@/utils/sendJson.js";

export async function validateSession(req: Request, res: Response) {
	const { statusCode, ...session } = await provisionAuthSession(
		getVerifiedClaims(req),
	);

	sendJson(res, statusCode, zPostAuthSessionResponse, session);
}
