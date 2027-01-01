-- A buyer passing their contract to a new buyer (التنازل), with the company's approval.
CREATE TABLE "unit_transfers" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "deal_id" TEXT NOT NULL,
    "from_customer_id" TEXT NOT NULL,
    "to_customer_id" TEXT NOT NULL,
    "fee" DECIMAL(15,2) NOT NULL CHECK ("fee" >= 0),
    "fee_reference" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "requested_by_id" TEXT NOT NULL,
    "decided_by_id" TEXT,
    "decided_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "unit_transfers_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "unit_transfers_organization_id_deal_id_idx" ON "unit_transfers"("organization_id", "deal_id");
CREATE UNIQUE INDEX "unit_transfers_one_pending" ON "unit_transfers"("deal_id") WHERE "status" = 'PENDING';
ALTER TABLE "unit_transfers" ADD CONSTRAINT "unit_transfers_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "unit_transfers" ADD CONSTRAINT "unit_transfers_deal_id_fkey" FOREIGN KEY ("deal_id") REFERENCES "deals"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "unit_transfers" ADD CONSTRAINT "unit_transfers_from_customer_id_fkey" FOREIGN KEY ("from_customer_id") REFERENCES "customers"("id") ON DELETE NO ACTION ON UPDATE CASCADE;
ALTER TABLE "unit_transfers" ADD CONSTRAINT "unit_transfers_to_customer_id_fkey" FOREIGN KEY ("to_customer_id") REFERENCES "customers"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- No browser access: the API is the only reader and writer.
ALTER TABLE "unit_transfers" ENABLE ROW LEVEL SECURITY;
