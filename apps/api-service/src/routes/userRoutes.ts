import express from "express";
import { listUsers } from "@/controllers/users/users.js";
import { authenticate } from "@/middleware/authenticate.js";
import { requireMember } from "@/middleware/requireMember.js";

const router = express.Router();

router.use(authenticate);

router.get("/", requireMember("OWNER", "ADMIN"), listUsers);

export default router;
