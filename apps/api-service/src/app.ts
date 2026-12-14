import cors from "cors";
import express from "express";
import { httpLogger } from "./helpers/pino-logger.js";
import prisma from "./helpers/prisma-client.js";
import organizationRoutes from "./routes/organizationRoutes.js";
import sessionRoutes from "./routes/sessionRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import { errorHandler } from "./utils/apiError.js";

const allowedOrigins = new Set(
	(process.env.ALLOWED_ORIGINS ?? "")
		.split(",")
		.map((origin) => origin.trim())
		.filter(Boolean),
);

export const app = express();

app.disable("x-powered-by");
app.use(express.json());
app.use(httpLogger);

app.use(
	cors({
		origin: (origin, callback) =>
			callback(null, !origin || allowedOrigins.has(origin)),
	}),
);

app.get("/v1/health", async (_req, res) => {
	try {
		await prisma.$queryRaw`SELECT 1`;
		res.json({ status: "ok" });
	} catch {
		res.status(503).json({ status: "unavailable" });
	}
});

app.use("/v1", sessionRoutes);
app.use("/v1/organizations", organizationRoutes);
app.use("/v1/users", userRoutes);

// Must be registered last.
app.use(errorHandler);
