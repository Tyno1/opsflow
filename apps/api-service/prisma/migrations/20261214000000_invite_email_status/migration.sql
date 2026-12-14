-- CreateEnum
CREATE TYPE "InviteEmailStatus" AS ENUM ('PENDING', 'SENT', 'FAILED');

-- AlterTable
ALTER TABLE "invites" ADD COLUMN     "emailMessageId" TEXT,
ADD COLUMN     "emailStatus" "InviteEmailStatus" NOT NULL DEFAULT 'PENDING';

-- CreateIndex
CREATE INDEX "invites_emailStatus_status_idx" ON "invites"("emailStatus", "status");


-- Invites created before email tracking have no known delivery, so they are marked for a resend.
UPDATE "invites" SET "emailStatus" = 'FAILED';
