-- Repairs a buyer asks for after receiving the unit.
CREATE TABLE "maintenance_requests" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "deal_id" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "vendor" TEXT,
    "reply" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "maintenance_requests_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "maintenance_requests_organization_id_status_idx" ON "maintenance_requests"("organization_id", "status");
CREATE INDEX "maintenance_requests_deal_id_idx" ON "maintenance_requests"("deal_id");
ALTER TABLE "maintenance_requests" ADD CONSTRAINT "maintenance_requests_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "maintenance_requests" ADD CONSTRAINT "maintenance_requests_deal_id_fkey" FOREIGN KEY ("deal_id") REFERENCES "deals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- No browser access: the API is the only reader and writer.
ALTER TABLE "maintenance_requests" ENABLE ROW LEVEL SECURITY;
