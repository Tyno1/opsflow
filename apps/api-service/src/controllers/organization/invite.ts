import {
	zDeleteOrganizationsInvitesByInviteIdPath,
	zGetOrganizationsInvitesQuery,
	zGetOrganizationsInvitesResponse,
	zPostOrganizationsInvitesBody,
	zPostOrganizationsInvitesByInviteIdResendPath,
	zPostOrganizationsInvitesByInviteIdResendResponse,
	zPostOrganizationsInvitesResponse,
} from "@repo/dtos/validation";
import type { Request, Response } from "express";
import { getAuthorizedMember } from "@/middleware/requireMember.js";
import {
	createOrganizationInvite,
	listOrganizationInvites,
	resendOrganizationInvite,
	revokeOrganizationInvite,
} from "@/services/organization/invite.js";
import { sendJson } from "@/utils/sendJson.js";

export async function createInvite(req: Request, res: Response) {
	const body = zPostOrganizationsInvitesBody.parse(req.body);
	const invite = await createOrganizationInvite(getAuthorizedMember(req), body);

	sendJson(res, 201, zPostOrganizationsInvitesResponse, invite);
}

export async function listInvites(req: Request, res: Response) {
	const query = zGetOrganizationsInvitesQuery.parse(req.query);
	const invites = await listOrganizationInvites(
		getAuthorizedMember(req),
		query,
	);

	sendJson(res, 200, zGetOrganizationsInvitesResponse, invites);
}

export async function resendInvite(req: Request, res: Response) {
	const { inviteId } = zPostOrganizationsInvitesByInviteIdResendPath.parse(
		req.params,
	);
	const invite = await resendOrganizationInvite(
		getAuthorizedMember(req),
		inviteId,
	);

	sendJson(res, 200, zPostOrganizationsInvitesByInviteIdResendResponse, invite);
}

export async function revokeInvite(req: Request, res: Response) {
	const { inviteId } = zDeleteOrganizationsInvitesByInviteIdPath.parse(
		req.params,
	);
	await revokeOrganizationInvite(getAuthorizedMember(req), inviteId);

	res.sendStatus(204);
}
