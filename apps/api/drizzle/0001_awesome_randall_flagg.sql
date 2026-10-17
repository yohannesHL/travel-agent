CREATE TABLE "travel"."service_requests" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"revision" integer NOT NULL,
	"data" jsonb NOT NULL
);
--> statement-breakpoint
ALTER TABLE "travel"."users" ADD COLUMN "role" text DEFAULT 'traveller' NOT NULL;--> statement-breakpoint
ALTER TABLE "travel"."service_requests" ADD CONSTRAINT "service_requests_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "travel"."users"("id") ON DELETE no action ON UPDATE no action;