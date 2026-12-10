import type { ErrorRequestHandler } from "express";
import { errors as joseErrors } from "jose";
import { ZodError } from "zod";
import { logger } from "@/helpers/pino-logger.js";

export type ApiErrorDefinition = {
	status: number;
	message: string;
	code?: string;
};

export class ApiError extends Error {
	readonly status: number;
	readonly code?: string;

	constructor({ status, message, code }: ApiErrorDefinition) {
		super(message);
		this.status = status;
		this.code = code;
		this.name = "ApiError";
	}

	toJSON() {
		return this.code
			? { code: this.code, message: this.message }
			: { message: this.message };
	}
}

export function apiError(status: number, message: string): ApiError;
export function apiError(def: ApiErrorDefinition): ApiError;
export function apiError(
	statusOrDef: number | ApiErrorDefinition,
	message?: string,
): ApiError {
	return new ApiError(
		typeof statusOrDef === "object"
			? statusOrDef
			: { status: statusOrDef, message: message ?? "" },
	);
}

export const errorHandler: ErrorRequestHandler = (error, req, res, next) => {
	if (res.headersSent) {
		next(error);
		return;
	}

	if (error instanceof ApiError) {
		res.status(error.status).json(error.toJSON());
		return;
	}

	if (error instanceof joseErrors.JOSEError) {
		res.status(401).json({ message: "Invalid or expired token" });
		return;
	}

	if (error instanceof ZodError) {
		res
			.status(400)
			.json({ message: error.issues.map((issue) => issue.message).join("; ") });
		return;
	}

	logger.error({ err: error }, `${req.method} ${req.originalUrl} failed`);
	res.status(500).json({ message: "Internal server error" });
};
