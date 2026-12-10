import express from "express";
import { syncSession } from "@/controllers/auth/session.js";
import { authenticate } from "@/middleware/authenticate.js";

const router = express.Router();

router.post("/auth/session", authenticate, syncSession);

export default router;
