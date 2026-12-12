-- DropIndex
DROP INDEX "organization_domains_domain_key";

-- DropIndex
DROP INDEX "organization_domains_organizationId_idx";

-- CreateIndex
CREATE UNIQUE INDEX "organization_domains_organizationId_domain_key" ON "organization_domains"("organizationId", "domain");

-- CreateIndex
CREATE UNIQUE INDEX "organization_domains_domain_key" ON "organization_domains"("domain") WHERE ("verified" = true);

