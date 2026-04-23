CREATE TYPE "public"."picking_status" AS ENUM('OPEN', 'PICKED');--> statement-breakpoint
CREATE TABLE "picking_list_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"outbound_transaction_id" uuid NOT NULL,
	"sku_id" uuid NOT NULL,
	"location_id" uuid NOT NULL,
	"qty" integer NOT NULL,
	"status" "picking_status" DEFAULT 'OPEN' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "adjustment_approvals" ADD COLUMN "sku_id" uuid;--> statement-breakpoint
ALTER TABLE "adjustment_approvals" ADD COLUMN "location_id" uuid;--> statement-breakpoint
ALTER TABLE "adjustment_approvals" ADD COLUMN "requested_qty" integer;--> statement-breakpoint
ALTER TABLE "picking_list_items" ADD CONSTRAINT "picking_list_items_outbound_transaction_id_inventory_transactions_id_fk" FOREIGN KEY ("outbound_transaction_id") REFERENCES "public"."inventory_transactions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "picking_list_items" ADD CONSTRAINT "picking_list_items_sku_id_skus_id_fk" FOREIGN KEY ("sku_id") REFERENCES "public"."skus"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "picking_list_items" ADD CONSTRAINT "picking_list_items_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "picking_list_outbound_idx" ON "picking_list_items" USING btree ("outbound_transaction_id");--> statement-breakpoint
ALTER TABLE "adjustment_approvals" ADD CONSTRAINT "adjustment_approvals_sku_id_skus_id_fk" FOREIGN KEY ("sku_id") REFERENCES "public"."skus"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "adjustment_approvals" ADD CONSTRAINT "adjustment_approvals_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE no action ON UPDATE no action;