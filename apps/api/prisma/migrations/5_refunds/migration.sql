-- Money paid back to a buyer of a cancelled deal. A wrong entry is voided, never deleted.
CREATE TABLE "refunds" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "deal_id" TEXT NOT NULL,
    "amount" DECIMAL(15,2) NOT NULL,
    "method" TEXT NOT NULL,
    "reference_number" TEXT,
    "reason" TEXT NOT NULL,
    "paid_at" TIMESTAMP(3) NOT NULL,
    "created_by_id" TEXT NOT NULL,
    "voided_at" TIMESTAMP(3),
    "void_reason" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "refunds_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "refunds_amount_positive" CHECK ("amount" > 0)
);

CREATE INDEX "refunds_organization_id_paid_at_idx" ON "refunds"("organization_id", "paid_at");
CREATE INDEX "refunds_deal_id_idx" ON "refunds"("deal_id");

ALTER TABLE "refunds" ADD CONSTRAINT "refunds_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "refunds" ADD CONSTRAINT "refunds_deal_id_fkey" FOREIGN KEY ("deal_id") REFERENCES "deals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- No browser access: the API is the only reader and writer.
ALTER TABLE "refunds" ENABLE ROW LEVEL SECURITY;
