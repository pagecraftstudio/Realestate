-- Cheque register. A cheque becomes money only when it clears (a payments row).
CREATE TYPE "cheque_status_enum" AS ENUM ('RECEIVED', 'DEPOSITED', 'CLEARED', 'BOUNCED', 'REPLACED', 'CANCELLED');

CREATE TABLE "cheques" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "deal_id" TEXT NOT NULL,
    "installment_id" TEXT,
    "cheque_number" TEXT NOT NULL,
    "bank_name" TEXT NOT NULL,
    "amount" DECIMAL(15,2) NOT NULL,
    "due_date" TIMESTAMP(3) NOT NULL,
    "status" "cheque_status_enum" NOT NULL DEFAULT 'RECEIVED',
    "deposited_at" TIMESTAMP(3),
    "cleared_at" TIMESTAMP(3),
    "bounced_at" TIMESTAMP(3),
    "bounce_reason" TEXT,
    "replaces_id" TEXT,
    "payment_id" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "cheques_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "cheques_amount_positive" CHECK ("amount" > 0)
);

CREATE UNIQUE INDEX "cheques_replaces_id_key" ON "cheques"("replaces_id");
CREATE UNIQUE INDEX "cheques_payment_id_key" ON "cheques"("payment_id");
CREATE INDEX "cheques_organization_id_status_due_date_idx" ON "cheques"("organization_id", "status", "due_date");
CREATE INDEX "cheques_deal_id_idx" ON "cheques"("deal_id");
CREATE UNIQUE INDEX "cheques_one_live_per_number" ON "cheques"("organization_id", lower("bank_name"), "cheque_number")
  WHERE "status" <> 'CANCELLED';

ALTER TABLE "cheques" ADD CONSTRAINT "cheques_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "cheques" ADD CONSTRAINT "cheques_deal_id_fkey" FOREIGN KEY ("deal_id") REFERENCES "deals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "cheques" ADD CONSTRAINT "cheques_installment_id_fkey" FOREIGN KEY ("installment_id") REFERENCES "installments"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "cheques" ADD CONSTRAINT "cheques_replaces_id_fkey" FOREIGN KEY ("replaces_id") REFERENCES "cheques"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "cheques" ADD CONSTRAINT "cheques_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "payments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- No browser access: the API is the only reader and writer.
ALTER TABLE "cheques" ENABLE ROW LEVEL SECURITY;
