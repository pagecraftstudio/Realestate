-- Maintenance and service charges, defined by each company and kept apart from the sale price.
CREATE TABLE "charge_types" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "method" TEXT NOT NULL,
    "value" DECIMAL(15,2) NOT NULL CHECK ("value" > 0),
    "frequency" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "charge_types_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "unit_charges" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "deal_id" TEXT NOT NULL,
    "type_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "amount" DECIMAL(15,2) NOT NULL CHECK ("amount" > 0),
    "due_date" DATE NOT NULL,
    "paid_at" TIMESTAMP(3),
    "paid_method" TEXT,
    "reference" TEXT,
    "voided_at" TIMESTAMP(3),
    CONSTRAINT "unit_charges_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "charge_types_organization_id_idx" ON "charge_types"("organization_id");
CREATE INDEX "unit_charges_organization_id_deal_id_idx" ON "unit_charges"("organization_id", "deal_id");
-- The same charge cannot be billed twice for one date; a voided one can be billed again.
CREATE UNIQUE INDEX "unit_charges_once" ON "unit_charges"("deal_id", "type_id", "due_date") WHERE "voided_at" IS NULL;
ALTER TABLE "charge_types" ADD CONSTRAINT "charge_types_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "unit_charges" ADD CONSTRAINT "unit_charges_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "unit_charges" ADD CONSTRAINT "unit_charges_deal_id_fkey" FOREIGN KEY ("deal_id") REFERENCES "deals"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "unit_charges" ADD CONSTRAINT "unit_charges_type_id_fkey" FOREIGN KEY ("type_id") REFERENCES "charge_types"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- No browser access: the API is the only reader and writer.
ALTER TABLE "charge_types" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "unit_charges" ENABLE ROW LEVEL SECURITY;
