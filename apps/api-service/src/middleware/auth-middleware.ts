import type { NextFunction, Request, Response } from "express";
import { syncSession } from "@/services/auth/session.js";
import { apiError } from "@/utils/apiError.js";

export default async function middleware(
	req: Request,
	_res: Response,
	next: NextFunction,
) {
	// Express 5 forwards a rejected promise to the error handler.
	const authorization = req.headers.authorization;
	if (!authorization?.startsWith("Bearer ")) {
		throw apiError(401, "Unauthorized, bearer token is required");
	}

	req.auth = await syncSession(authorization.slice("Bearer ".length));
	next();
}
