import express from "express";
import { validateSession } from "@/controllers/auth/session.js";
import { authenticate } from "@/middleware/authenticate.js";

const router = express.Router();

router.post("/auth/session", authenticate, validateSession);

export default router;
