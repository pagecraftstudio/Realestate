-- A company's own web address, set by MALAKY.
ALTER TABLE "marketplace_profiles" ADD COLUMN "domain" TEXT;
CREATE UNIQUE INDEX "marketplace_profiles_domain_key" ON "marketplace_profiles"("domain");
