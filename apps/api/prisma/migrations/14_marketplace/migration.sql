-- Publishing to the public marketplace: company opt-in, then each unit on its own.
CREATE TABLE "marketplace_profiles" (
    "organization_id" TEXT NOT NULL,
    "participation" TEXT NOT NULL DEFAULT 'NOT_ENROLLED',
    "trusted" BOOLEAN NOT NULL DEFAULT false,
    "trusted_at" TIMESTAMP(3),
    "suspended" BOOLEAN NOT NULL DEFAULT false,
    "details" JSONB NOT NULL DEFAULT '{}',
    "enrolled_at" TIMESTAMP(3),
    "enrolled_by_id" TEXT,
    CONSTRAINT "marketplace_profiles_pkey" PRIMARY KEY ("organization_id")
);
CREATE TABLE "marketplace_listings" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "unit_id" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "review_required" BOOLEAN NOT NULL DEFAULT false,
    "snapshot" JSONB NOT NULL,
    "feedback" TEXT,
    "submitted_at" TIMESTAMP(3),
    "published_at" TIMESTAMP(3),
    "moderated_at" TIMESTAMP(3),
    "moderated_by_id" TEXT,
    CONSTRAINT "marketplace_listings_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "marketplace_listings_unit_id_key" ON "marketplace_listings"("unit_id");
CREATE INDEX "marketplace_listings_status_published_at_idx" ON "marketplace_listings"("status", "published_at");
CREATE INDEX "marketplace_listings_organization_id_idx" ON "marketplace_listings"("organization_id");
ALTER TABLE "marketplace_profiles" ADD CONSTRAINT "marketplace_profiles_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "marketplace_listings" ADD CONSTRAINT "marketplace_listings_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "marketplace_listings" ADD CONSTRAINT "marketplace_listings_unit_id_fkey" FOREIGN KEY ("unit_id") REFERENCES "units"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- No browser access: the API is the only reader and writer.
ALTER TABLE "marketplace_profiles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "marketplace_listings" ENABLE ROW LEVEL SECURITY;
