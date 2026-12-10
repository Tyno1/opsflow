import type { Prisma } from "@/generated/prisma/client.js";

/** Finds the user signed in with this Entra ID object ID (`oid`). */
export function byEntraIdentity(oid: string) {
	return {
		identityProvider_externalId: {
			identityProvider: "ENTRA_ID",
			externalId: oid,
		},
	} satisfies Prisma.UserWhereUniqueInput;
}
