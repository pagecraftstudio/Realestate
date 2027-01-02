-- An owner asks to resell or rent out their unit.
CREATE TABLE "owner_requests" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "deal_id" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "asking" DECIMAL(15,2),
    "note" TEXT,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "reply" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "owner_requests_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "owner_requests_organization_id_status_idx" ON "owner_requests"("organization_id", "status");
CREATE UNIQUE INDEX "owner_requests_one_open" ON "owner_requests"("deal_id", "kind") WHERE "status" IN ('OPEN', 'IN_PROGRESS');

ALTER TABLE "owner_requests" ADD CONSTRAINT "owner_requests_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "owner_requests" ADD CONSTRAINT "owner_requests_deal_id_fkey" FOREIGN KEY ("deal_id") REFERENCES "deals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- No browser access: the API is the only reader and writer.
ALTER TABLE "owner_requests" ENABLE ROW LEVEL SECURITY;

ALTER TABLE "leases" ADD COLUMN "deposit_returned" DECIMAL(15,2) CHECK ("deposit_returned" >= 0);
