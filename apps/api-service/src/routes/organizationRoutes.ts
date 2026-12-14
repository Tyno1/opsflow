import express from "express";
import { bootstrapOrganization } from "@/controllers/organization/bootstrap.js";
import {
	createInvite,
	listInvites,
	resendInvite,
	revokeInvite,
} from "@/controllers/organization/invite.js";
import { getCurrentOrganization } from "@/controllers/organization/me.js";
import { authenticate } from "@/middleware/authenticate.js";
import { requireMember } from "@/middleware/requireMember.js";

const router = express.Router();

router.use(authenticate);

router.post("/bootstrap", bootstrapOrganization);

const inviteAdmins = requireMember("OWNER", "ADMIN");
router.post("/invites", inviteAdmins, createInvite);
router.get("/invites", inviteAdmins, listInvites);
router.post("/invites/:inviteId/resend", inviteAdmins, resendInvite);
router.delete("/invites/:inviteId", inviteAdmins, revokeInvite);
router.get("/me", requireMember(), getCurrentOrganization);

export default router;
