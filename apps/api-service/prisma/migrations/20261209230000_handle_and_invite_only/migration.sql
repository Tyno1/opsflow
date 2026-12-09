-- Organizations are identified by a handle instead of a subdomain, and
-- joining an existing organization is invite-only.

-- Rename organizations.subdomain to handle (data and uniqueness kept).
ALTER TABLE "organizations" RENAME COLUMN "subdomain" TO "handle";
ALTER INDEX "organizations_subdomain_key" RENAME TO "organizations_handle_key";

-- Remove the PENDING_APPROVAL status. Such users never had access; they
-- become PENDING_ONBOARDING with no organization, like any new sign-up.
UPDATE "users"
SET "status" = 'PENDING_ONBOARDING', "organizationId" = NULL, "role" = NULL
WHERE "status" = 'PENDING_APPROVAL';

CREATE TYPE "UserStatus_new" AS ENUM ('PENDING_ONBOARDING', 'ACTIVE', 'DEACTIVATED');
ALTER TABLE "users" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "users" ALTER COLUMN "status" TYPE "UserStatus_new" USING ("status"::text::"UserStatus_new");
ALTER TYPE "UserStatus" RENAME TO "UserStatus_old";
ALTER TYPE "UserStatus_new" RENAME TO "UserStatus";
DROP TYPE "public"."UserStatus_old";
ALTER TABLE "users" ALTER COLUMN "status" SET DEFAULT 'ACTIVE';
