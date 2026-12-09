-- Rename the AGENT role to SPECIALIST and remove VENDOR.
-- Existing VENDOR users and invites become REQUESTER, the role with the
-- same permissions.

-- AlterEnum: Role
CREATE TYPE "Role_new" AS ENUM ('OWNER', 'ADMIN', 'SPECIALIST', 'REQUESTER');
ALTER TABLE "users" ALTER COLUMN "role" TYPE "Role_new" USING (
  CASE "role"::text
    WHEN 'AGENT' THEN 'SPECIALIST'
    WHEN 'VENDOR' THEN 'REQUESTER'
    ELSE "role"::text
  END
)::"Role_new";
ALTER TABLE "invites" ALTER COLUMN "role" TYPE "Role_new" USING (
  CASE "role"::text
    WHEN 'AGENT' THEN 'SPECIALIST'
    WHEN 'VENDOR' THEN 'REQUESTER'
    ELSE "role"::text
  END
)::"Role_new";
ALTER TYPE "Role" RENAME TO "Role_old";
ALTER TYPE "Role_new" RENAME TO "Role";
DROP TYPE "public"."Role_old";

-- AlterEnum: NotificationType
ALTER TYPE "NotificationType" RENAME VALUE 'TICKET_AGENT_REPLIED' TO 'TICKET_SPECIALIST_REPLIED';
