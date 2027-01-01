-- An owner's unit rented out: the lease and its rent schedule.
CREATE TABLE "leases" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "deal_id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "rent" DECIMAL(15,2) NOT NULL CHECK ("rent" > 0),
    "frequency" TEXT NOT NULL,
    "deposit" DECIMAL(15,2) NOT NULL DEFAULT 0 CHECK ("deposit" >= 0),
    "registry_number" TEXT,
    "notice_days" INTEGER NOT NULL DEFAULT 90,
    "ended_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "leases_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "rent_dues" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "lease_id" TEXT NOT NULL,
    "due_date" DATE NOT NULL,
    "amount" DECIMAL(15,2) NOT NULL CHECK ("amount" > 0),
    "paid_at" TIMESTAMP(3),
    "paid_method" TEXT,
    "reference" TEXT,
    "voided_at" TIMESTAMP(3),
    CONSTRAINT "rent_dues_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "leases_organization_id_ended_at_end_date_idx" ON "leases"("organization_id", "ended_at", "end_date");
CREATE INDEX "leases_deal_id_idx" ON "leases"("deal_id");
-- One running lease per unit sale.
CREATE UNIQUE INDEX "leases_one_running" ON "leases"("deal_id") WHERE "ended_at" IS NULL;
CREATE INDEX "rent_dues_organization_id_lease_id_idx" ON "rent_dues"("organization_id", "lease_id");
ALTER TABLE "leases" ADD CONSTRAINT "leases_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "leases" ADD CONSTRAINT "leases_deal_id_fkey" FOREIGN KEY ("deal_id") REFERENCES "deals"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "leases" ADD CONSTRAINT "leases_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "customers"("id") ON DELETE NO ACTION ON UPDATE CASCADE;
ALTER TABLE "rent_dues" ADD CONSTRAINT "rent_dues_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "rent_dues" ADD CONSTRAINT "rent_dues_lease_id_fkey" FOREIGN KEY ("lease_id") REFERENCES "leases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- No browser access: the API is the only reader and writer.
ALTER TABLE "leases" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "rent_dues" ENABLE ROW LEVEL SECURITY;
