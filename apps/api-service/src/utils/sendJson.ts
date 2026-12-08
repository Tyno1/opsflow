import type { Response } from "express";
import { z } from "zod";

/**
 * The value before `res.json()` serializes it: anywhere the contract has a
 * string, a Date is also accepted, because JSON.stringify turns Dates into ISO
 * strings. Everything else must already match the contract type.
 */
type JsonInput<T> = T extends string
	? T | Date
	: T extends readonly (infer U)[]
		? JsonInput<U>[]
		: T extends object
			? { [K in keyof T]: JsonInput<T[K]> }
			: T;

const checkResponses = process.env.NODE_ENV !== "production";

/**
 * Sends a response typed against its contract schema. Outside production the
 * JSON form (exactly what the client receives) is checked against the schema;
 * a mismatch is a server bug, so it fails as a 500, not a 400.
 */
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
