import {
	zDeleteOrganizationsInvitesByInviteIdPath,
	zGetOrganizationsInvitesQuery,
	zGetOrganizationsInvitesResponse,
	zPostOrganizationsInvitesBody,
	zPostOrganizationsInvitesResponse,
} from "@repo/dtos/validation";
import type { Request, Response } from "express";
import { getAuthorizedMember } from "@/middleware/requireMember.js";
import {
	createOrganizationInvite,
	deleteOrganizationInvite,
	listOrganizationInvites,
} from "@/services/organization/invite.js";
import { sendJson } from "@/utils/sendJson.js";

export async function createOrganisationInvite(req: Request, res: Response) {
	const body = zPostOrganizationsInvitesBody.parse(req.body);
	const invite = await createOrganizationInvite(getAuthorizedMember(req), body);

	sendJson(res, 201, zPostOrganizationsInvitesResponse, invite);
}

export async function getOrganisationInvite(req: Request, res: Response) {
	const query = zGetOrganizationsInvitesQuery.parse(req.query);
	const invites = await listOrganizationInvites(
		getAuthorizedMember(req),
		query,
	);

	sendJson(res, 200, zGetOrganizationsInvitesResponse, invites);
}

export async function deleteOrganisationInvite(req: Request, res: Response) {
	const { inviteId } = zDeleteOrganizationsInvitesByInviteIdPath.parse(
		req.params,
	);
	await deleteOrganizationInvite(getAuthorizedMember(req), inviteId);

	res.sendStatus(204);
}
