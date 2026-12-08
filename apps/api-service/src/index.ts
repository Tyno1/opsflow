import "dotenv/config";
import cors from "cors";
import express from "express";
import { httpLogger, logger } from "./helpers/pino-logger.js";
import organizationRoutes from "./routes/organizationRoutes.js";
import sessionRoutes from "./routes/sessionRoutes.js";
import { errorHandler } from "./utils/apiError.js";

const app = express();
const port = Number(process.env.PORT ?? 4000);

const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(",") ?? [];
const corsOptions = {
	origin: (
		origin: string | undefined,
		callback: (err: Error | null, origin?: string) => void,
	) => {
		if (!origin || allowedOrigins.includes(origin)) {
			callback(null, origin);
		} else {
			callback(new Error("Not allowed by CORS"));
		}
	},
};

app.use(express.json());
app.use(httpLogger);
app.use(cors(corsOptions));
app.use("/v1", sessionRoutes);
app.use("/v1/organizations", organizationRoutes);

app.get("/v1/health", (_req, res) => {
	res.json({ status: "ok" satisfies "ok" });
});

// Must be registered last.
app.use(errorHandler);

app.listen(port, () => {
	logger.info(`Backend listening on http://localhost:${port}`);
});
