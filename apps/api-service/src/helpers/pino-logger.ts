import { pino } from "pino";
import { pinoHttp } from "pino-http";

const isProduction = process.env.NODE_ENV === "production";

export const logger = pino({
	level: process.env.LOG_LEVEL ?? "info",
	redact: {
		paths: [
			"req.headers.authorization",
			"req.headers.cookie",
			'res.headers["set-cookie"]',
		],
		censor: "[REDACTED]",
	},
	...(isProduction
		? {}
		: { transport: { target: "pino-pretty", options: { colorize: true } } }),
});

export const httpLogger = pinoHttp({
	logger,
	autoLogging: { ignore: (req) => !req.url?.startsWith("/v1/") },
});
