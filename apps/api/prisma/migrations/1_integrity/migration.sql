-- Reservation and deal history per unit; one live record at a time.
DROP INDEX "reservations_unit_id_key";
DROP INDEX "deals_unit_id_key";
CREATE INDEX "reservations_unit_id_idx" ON "reservations"("unit_id");
CREATE INDEX "deals_unit_id_idx" ON "deals"("unit_id");
CREATE UNIQUE INDEX "reservations_one_active_per_unit" ON "reservations"("unit_id") WHERE "status" = 'ACTIVE';
CREATE UNIQUE INDEX "deals_one_open_per_unit" ON "deals"("unit_id") WHERE "status" NOT IN ('CANCELLED', 'COMPLETED');
CREATE UNIQUE INDEX "deals_organization_id_deal_number_key" ON "deals"("organization_id", "deal_number");

ALTER TABLE "payments" ADD COLUMN "idempotency_key" TEXT;
CREATE UNIQUE INDEX "payments_organization_id_idempotency_key_key" ON "payments"("organization_id", "idempotency_key");

-- Last line of defence for money columns.
ALTER TABLE "payments" ADD CONSTRAINT "payments_amount_positive" CHECK ("amount" > 0);
ALTER TABLE "installments" ADD CONSTRAINT "installments_paid_within_amount"
  CHECK ("paid_amount" >= 0 AND "paid_amount" <= "amount" AND "remaining_amount" >= 0);

ALTER TABLE "users" ADD COLUMN "invited_at" TIMESTAMP(3);
