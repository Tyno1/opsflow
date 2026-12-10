import type { NextFunction, Request, Response } from "express";
import {
	type EntraIdClaims,
	verifyBearerToken,
} from "@/services/auth/session.js";
import { apiError } from "@/utils/apiError.js";

export async function authenticate(
	req: Request,
	_res: Response,
	next: NextFunction,
) {
	// Express 5 forwards a rejected promise to the error handler.
	const authorization = req.headers.authorization;
	if (!authorization?.startsWith("Bearer ")) {
		throw apiError(401, "Unauthorized, bearer token is required");
	}

	req.auth = await verifyBearerToken(authorization.slice("Bearer ".length));
	next();
}

export function getVerifiedClaims(req: Request): EntraIdClaims {
	if (!req.auth) {
		throw new Error("getVerifiedClaims() used on a route without authenticate");
	}
	return req.auth;
}
