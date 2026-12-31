-- related_id points at different tables by related_type. These two keys required it to be a
-- customer AND a deal at once, so no document could ever be saved.
ALTER TABLE "documents" DROP CONSTRAINT "documents_customer_fk";
ALTER TABLE "documents" DROP CONSTRAINT "documents_deal_fk";
