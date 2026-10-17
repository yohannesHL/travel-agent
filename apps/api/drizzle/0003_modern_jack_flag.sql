ALTER TABLE "travel"."reservation_offers" ALTER COLUMN "user_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "travel"."trips" ALTER COLUMN "user_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "travel"."reservation_offers" ADD COLUMN "guest_hash" text;--> statement-breakpoint
ALTER TABLE "travel"."trips" ADD COLUMN "guest_hash" text;--> statement-breakpoint
CREATE INDEX "reservation_offers_guest_idx" ON "travel"."reservation_offers" USING btree ("guest_hash");--> statement-breakpoint
CREATE INDEX "trips_guest_idx" ON "travel"."trips" USING btree ("guest_hash");--> statement-breakpoint
ALTER TABLE "travel"."reservation_offers" ADD CONSTRAINT "reservation_offers_owner" CHECK (("travel"."reservation_offers"."user_id" is null) <> ("travel"."reservation_offers"."guest_hash" is null));--> statement-breakpoint
ALTER TABLE "travel"."trips" ADD CONSTRAINT "trips_owner" CHECK (("travel"."trips"."user_id" is null) <> ("travel"."trips"."guest_hash" is null));