import type { NextFunction, Request, Response } from "express";
import type { Role } from "@/generated/prisma/client.js";
import prisma from "@/helpers/prisma-client.js";
import { apiError } from "@/utils/apiError.js";
import { getVerifiedClaims } from "./authenticate.js";

export type Actor = {
	userId: string;
	organizationId: string;
	role: Role;
};

export function requireMember(...roles: Role[]) {
	return async (req: Request, _res: Response, next: NextFunction) => {
		const claims = getVerifiedClaims(req);
		const user = await prisma.user.findUnique({
			where: {
				identityProvider_externalId: {
					identityProvider: "ENTRA_ID",
					externalId: claims.oid,
				},
			},
			select: { id: true, organizationId: true, role: true, status: true },
		});

		if (
			user?.status !== "ACTIVE" ||
			!user.organizationId ||
			!user.role ||
			(roles.length > 0 && !roles.includes(user.role))
		) {
			throw apiError(403, "Insufficient permissions");
		}

		req.actor = {
			userId: user.id,
			organizationId: user.organizationId,
			role: user.role,
		};
		next();
	};
}

export function getAuthorizedMember(req: Request): Actor {
	if (!req.actor) {
		throw new Error(
			"getAuthorizedMember() used on a route without requireMember",
		);
	}
	return req.actor;
}
