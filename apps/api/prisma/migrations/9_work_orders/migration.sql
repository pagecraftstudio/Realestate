-- A repair request doubles as the work order: when the vendor visits and what it cost.
ALTER TABLE "maintenance_requests" ADD COLUMN "visit_on" DATE;
ALTER TABLE "maintenance_requests" ADD COLUMN "cost" DECIMAL(15,2) CHECK ("cost" >= 0);
