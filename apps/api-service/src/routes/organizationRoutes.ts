import express from "express";
import { bootstrapOrganization } from "@/controllers/organization/bootstrap.js";
import {
	createInvite,
	listInvites,
	revokeInvite,
} from "@/controllers/organization/invite.js";
import { getCurrentUserOrganisation } from "@/controllers/organization/me.js";
import { authenticate } from "@/middleware/authenticate.js";
import { requireMember } from "@/middleware/requireMember.js";

const router = express.Router();

router.use(authenticate);

router.post("/bootstrap", bootstrapOrganization);

const inviteAdmins = requireMember("OWNER", "ADMIN");
router.post("/invites", inviteAdmins, createInvite);
router.get("/invites", inviteAdmins, listInvites);
router.delete("/invites/:inviteId", inviteAdmins, revokeInvite);
router.get("/me", requireMember(), getCurrentUserOrganisation);

export default router;
