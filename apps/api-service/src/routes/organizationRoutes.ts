import express from "express";
import { bootstrapOrganization } from "@/controllers/organization/bootstrap.js";
import {
	createOrganisationInvite,
	deleteOrganisationInvite,
	getOrganisationInvite,
} from "@/controllers/organization/invite.js";
import { authenticate } from "@/middleware/authenticate.js";
import { requireMember } from "@/middleware/requireMember.js";

const router = express.Router();

router.use(authenticate);

router.post("/bootstrap", bootstrapOrganization);

const inviteAdmins = requireMember("OWNER", "ADMIN");
router.post("/invites", inviteAdmins, createOrganisationInvite);
router.get("/invites", inviteAdmins, getOrganisationInvite);
router.delete("/invites/:inviteId", inviteAdmins, deleteOrganisationInvite);

export default router;
