-- A hold an agent made that a manager has not yet approved.
ALTER TABLE "reservations" ADD COLUMN "awaiting_approval" BOOLEAN NOT NULL DEFAULT false;
