CREATE TABLE "travel"."reservation_offers" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"data" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "travel"."reservations" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"offer_id" uuid NOT NULL,
	"status" text NOT NULL,
	"data" jsonb NOT NULL,
	CONSTRAINT "reservations_offer_id_unique" UNIQUE("offer_id")
);
--> statement-breakpoint
ALTER TABLE "travel"."reservation_offers" ADD CONSTRAINT "reservation_offers_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "travel"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "travel"."reservations" ADD CONSTRAINT "reservations_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "travel"."users"("id") ON DELETE no action ON UPDATE no action;