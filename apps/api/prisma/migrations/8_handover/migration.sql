-- Delivering a sold unit: checklist and keys per deal, plus the defects found.
CREATE TABLE "handovers" (
    "deal_id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "checked" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "handed_over_at" TIMESTAMP(3),
    "received_by" TEXT,
    "keys_count" INTEGER,
    CONSTRAINT "handovers_pkey" PRIMARY KEY ("deal_id")
);
CREATE TABLE "handover_defects" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "deal_id" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "document_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fixed_at" TIMESTAMP(3),
    CONSTRAINT "handover_defects_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "handovers_organization_id_idx" ON "handovers"("organization_id");
CREATE INDEX "handover_defects_organization_id_deal_id_idx" ON "handover_defects"("organization_id", "deal_id");

ALTER TABLE "handovers" ADD CONSTRAINT "handovers_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "handovers" ADD CONSTRAINT "handovers_deal_id_fkey" FOREIGN KEY ("deal_id") REFERENCES "deals"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "handover_defects" ADD CONSTRAINT "handover_defects_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "handover_defects" ADD CONSTRAINT "handover_defects_deal_id_fkey" FOREIGN KEY ("deal_id") REFERENCES "deals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- No browser access: the API is the only reader and writer.
ALTER TABLE "handovers" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "handover_defects" ENABLE ROW LEVEL SECURITY;
