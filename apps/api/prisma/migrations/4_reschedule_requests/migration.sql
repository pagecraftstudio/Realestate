-- A requested change to a deal's unpaid installments. Nothing moves until it is approved.
CREATE TABLE "reschedule_requests" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "deal_id" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "reason" TEXT NOT NULL,
    "changes" JSONB NOT NULL,
    "requested_by_id" TEXT NOT NULL,
    "decided_by_id" TEXT,
    "decided_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "reschedule_requests_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "reschedule_requests_status_check" CHECK ("status" IN ('PENDING', 'APPROVED', 'REJECTED'))
);

CREATE INDEX "reschedule_requests_organization_id_status_idx" ON "reschedule_requests"("organization_id", "status");
CREATE INDEX "reschedule_requests_deal_id_idx" ON "reschedule_requests"("deal_id");
CREATE UNIQUE INDEX "reschedule_requests_one_pending_per_deal" ON "reschedule_requests"("deal_id") WHERE "status" = 'PENDING';

ALTER TABLE "reschedule_requests" ADD CONSTRAINT "reschedule_requests_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "reschedule_requests" ADD CONSTRAINT "reschedule_requests_deal_id_fkey" FOREIGN KEY ("deal_id") REFERENCES "deals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- No browser access: the API is the only reader and writer.
ALTER TABLE "reschedule_requests" ENABLE ROW LEVEL SECURITY;
