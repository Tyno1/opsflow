import type { Response } from "express";
import { z } from "zod";

type JsonInput<T> = T extends string
	? T | Date
	: T extends readonly (infer U)[]
		? JsonInput<U>[]
		: T extends object
			? { [K in keyof T]: JsonInput<T[K]> }
			: T;

const checkResponses = process.env.NODE_ENV !== "production";

export function sendJson<T extends z.ZodType>(
	res: Response,
	status: number,
	schema: T,
	data: JsonInput<z.output<T>>,
): void {
	if (checkResponses) {
		const result = schema.safeParse(JSON.parse(JSON.stringify(data)));
		if (!result.success) {
			throw new Error(
				`Response does not match the API contract:\n${z.prettifyError(result.error)}`,
				{ cause: result.error },
			);
		}
	}

	res.status(status).json(data);
}
