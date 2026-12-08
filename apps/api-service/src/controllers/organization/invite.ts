import {
	zDeleteOrganizationsInvitesByInviteIdPath,
	zGetOrganizationsInvitesQuery,
	zGetOrganizationsInvitesResponse,
	zPostOrganizationsInvitesBody,
	zPostOrganizationsInvitesResponse,
} from "@repo/dtos/validation";
import type { Request, Response } from "express";
import {
	createOrganizationInvite,
	deleteOrganizationInvite,
	listOrganizationInvites,
} from "@/services/organization/invite.js";
import { apiError } from "@/utils/apiError.js";
import { sendJson } from "@/utils/sendJson.js";

export async function createOrganisationInvite(req: Request, res: Response) {
	if (!req.auth) {
		throw apiError(401, "Unauthorized, bearer token is required");
	}

	const body = zPostOrganizationsInvitesBody.parse(req.body);
	const invite = await createOrganizationInvite(req.auth, body);

	sendJson(res, 201, zPostOrganizationsInvitesResponse, invite);
}

export async function getOrganisationInvite(req: Request, res: Response) {
	if (!req.auth) {
		throw apiError(401, "Unauthorized, bearer token is required");
	}

	const query = zGetOrganizationsInvitesQuery.parse(req.query);
	const invites = await listOrganizationInvites(req.auth, query);

	sendJson(res, 200, zGetOrganizationsInvitesResponse, invites);
}

export async function deleteOrganisationInvite(req: Request, res: Response) {
	if (!req.auth) {
		throw apiError(401, "Unauthorized, bearer token is required");
	}

	const { inviteId } = zDeleteOrganizationsInvitesByInviteIdPath.parse(
		req.params,
	);
	await deleteOrganizationInvite(req.auth, inviteId);

	res.sendStatus(204);
}
