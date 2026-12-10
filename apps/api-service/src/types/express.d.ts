import type { Actor } from "@/middleware/requireMember.js";
import type { EntraIdClaims } from "@/services/auth/session.js";

declare global {
	namespace Express {
		interface Request {
			/** Set by `authenticate`. */
			auth?: EntraIdClaims;
			/** Set by `requireMember`. */
			actor?: Actor;
		}
	}
}
