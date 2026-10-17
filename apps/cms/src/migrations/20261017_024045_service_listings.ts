import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_service_listings_service" AS ENUM('hotels', 'tours', 'cars', 'visa');
  CREATE TYPE "public"."enum_service_listings_unit_price_currency" AS ENUM('ETB', 'USD', 'EUR', 'GBP');
  CREATE TYPE "public"."enum_service_listings_price_unit" AS ENUM('roomNight', 'day', 'person', 'booking');
  CREATE TYPE "public"."enum_service_listings_hotel_class" AS ENUM('any', 'standard', 'premium', 'luxury');
  CREATE TYPE "public"."enum_service_listings_driver" AS ENUM('either', 'withDriver', 'selfDrive');
  CREATE TYPE "public"."enum_service_listings_assistance" AS ENUM('visaApplication', 'documentReview', 'documentAssistance');
  CREATE TYPE "public"."enum_service_listings_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__service_listings_v_version_service" AS ENUM('hotels', 'tours', 'cars', 'visa');
  CREATE TYPE "public"."enum__service_listings_v_version_unit_price_currency" AS ENUM('ETB', 'USD', 'EUR', 'GBP');
  CREATE TYPE "public"."enum__service_listings_v_version_price_unit" AS ENUM('roomNight', 'day', 'person', 'booking');
  CREATE TYPE "public"."enum__service_listings_v_version_hotel_class" AS ENUM('any', 'standard', 'premium', 'luxury');
  CREATE TYPE "public"."enum__service_listings_v_version_driver" AS ENUM('either', 'withDriver', 'selfDrive');
  CREATE TYPE "public"."enum__service_listings_v_version_assistance" AS ENUM('visaApplication', 'documentReview', 'documentAssistance');
  CREATE TYPE "public"."enum__service_listings_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__service_listings_v_published_locale" AS ENUM('en', 'fr');
  CREATE TABLE "service_listings_search_terms" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "label" varchar
  );

  CREATE TABLE "service_listings" (
    "id" serial PRIMARY KEY NOT NULL,
    "slug" varchar,
    "service" "enum_service_listings_service",
    "image" varchar,
    "unit_price_amount" numeric,
    "unit_price_currency" "enum_service_listings_unit_price_currency" DEFAULT 'ETB',
    "price_unit" "enum_service_listings_price_unit",
    "available" boolean DEFAULT true,
    "capacity" numeric DEFAULT 30,
    "hotel_class" "enum_service_listings_hotel_class" DEFAULT 'any',
    "driver" "enum_service_listings_driver" DEFAULT 'either',
    "assistance" "enum_service_listings_assistance" DEFAULT 'visaApplication',
    "duration_days" numeric DEFAULT 7,
    "destination_slug" varchar,
    "sort_order" numeric DEFAULT 0,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "_status" "enum_service_listings_status" DEFAULT 'draft'
  );

  CREATE TABLE "service_listings_locales" (
    "title" varchar,
    "description" varchar,
    "location" varchar,
    "image_alt" varchar,
    "id" serial PRIMARY KEY NOT NULL,
    "_locale" "_locales" NOT NULL,
    "_parent_id" integer NOT NULL
  );

  CREATE TABLE "_service_listings_v_version_search_terms" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" serial PRIMARY KEY NOT NULL,
    "label" varchar,
    "_uuid" varchar
  );

  CREATE TABLE "_service_listings_v" (
    "id" serial PRIMARY KEY NOT NULL,
    "parent_id" integer,
    "version_slug" varchar,
    "version_service" "enum__service_listings_v_version_service",
    "version_image" varchar,
    "version_unit_price_amount" numeric,
    "version_unit_price_currency" "enum__service_listings_v_version_unit_price_currency" DEFAULT 'ETB',
    "version_price_unit" "enum__service_listings_v_version_price_unit",
    "version_available" boolean DEFAULT true,
    "version_capacity" numeric DEFAULT 30,
    "version_hotel_class" "enum__service_listings_v_version_hotel_class" DEFAULT 'any',
    "version_driver" "enum__service_listings_v_version_driver" DEFAULT 'either',
    "version_assistance" "enum__service_listings_v_version_assistance" DEFAULT 'visaApplication',
    "version_duration_days" numeric DEFAULT 7,
    "version_destination_slug" varchar,
    "version_sort_order" numeric DEFAULT 0,
    "version_updated_at" timestamp(3) with time zone,
    "version_created_at" timestamp(3) with time zone,
    "version__status" "enum__service_listings_v_version_status" DEFAULT 'draft',
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "snapshot" boolean,
    "published_locale" "enum__service_listings_v_published_locale",
    "latest" boolean
  );

  CREATE TABLE "_service_listings_v_locales" (
    "version_title" varchar,
    "version_description" varchar,
    "version_location" varchar,
    "version_image_alt" varchar,
    "id" serial PRIMARY KEY NOT NULL,
    "_locale" "_locales" NOT NULL,
    "_parent_id" integer NOT NULL
  );

  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "service_listings_id" integer;
  ALTER TABLE "service_listings_search_terms" ADD CONSTRAINT "service_listings_search_terms_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."service_listings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "service_listings_locales" ADD CONSTRAINT "service_listings_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."service_listings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_service_listings_v_version_search_terms" ADD CONSTRAINT "_service_listings_v_version_search_terms_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_service_listings_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_service_listings_v" ADD CONSTRAINT "_service_listings_v_parent_id_service_listings_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."service_listings"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_service_listings_v_locales" ADD CONSTRAINT "_service_listings_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_service_listings_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "service_listings_search_terms_order_idx" ON "service_listings_search_terms" USING btree ("_order");
  CREATE INDEX "service_listings_search_terms_parent_id_idx" ON "service_listings_search_terms" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "service_listings_slug_idx" ON "service_listings" USING btree ("slug");
  CREATE INDEX "service_listings_service_idx" ON "service_listings" USING btree ("service");
  CREATE INDEX "service_listings_updated_at_idx" ON "service_listings" USING btree ("updated_at");
  CREATE INDEX "service_listings_created_at_idx" ON "service_listings" USING btree ("created_at");
  CREATE INDEX "service_listings__status_idx" ON "service_listings" USING btree ("_status");
  CREATE UNIQUE INDEX "service_listings_locales_locale_parent_id_unique" ON "service_listings_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_service_listings_v_version_search_terms_order_idx" ON "_service_listings_v_version_search_terms" USING btree ("_order");
  CREATE INDEX "_service_listings_v_version_search_terms_parent_id_idx" ON "_service_listings_v_version_search_terms" USING btree ("_parent_id");
  CREATE INDEX "_service_listings_v_parent_idx" ON "_service_listings_v" USING btree ("parent_id");
  CREATE INDEX "_service_listings_v_version_version_slug_idx" ON "_service_listings_v" USING btree ("version_slug");
  CREATE INDEX "_service_listings_v_version_version_service_idx" ON "_service_listings_v" USING btree ("version_service");
  CREATE INDEX "_service_listings_v_version_version_updated_at_idx" ON "_service_listings_v" USING btree ("version_updated_at");
  CREATE INDEX "_service_listings_v_version_version_created_at_idx" ON "_service_listings_v" USING btree ("version_created_at");
  CREATE INDEX "_service_listings_v_version_version__status_idx" ON "_service_listings_v" USING btree ("version__status");
  CREATE INDEX "_service_listings_v_created_at_idx" ON "_service_listings_v" USING btree ("created_at");
  CREATE INDEX "_service_listings_v_updated_at_idx" ON "_service_listings_v" USING btree ("updated_at");
  CREATE INDEX "_service_listings_v_snapshot_idx" ON "_service_listings_v" USING btree ("snapshot");
  CREATE INDEX "_service_listings_v_published_locale_idx" ON "_service_listings_v" USING btree ("published_locale");
  CREATE INDEX "_service_listings_v_latest_idx" ON "_service_listings_v" USING btree ("latest");
  CREATE UNIQUE INDEX "_service_listings_v_locales_locale_parent_id_unique" ON "_service_listings_v_locales" USING btree ("_locale","_parent_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_service_listings_fk" FOREIGN KEY ("service_listings_id") REFERENCES "public"."service_listings"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_service_listings_id_idx" ON "payload_locked_documents_rels" USING btree ("service_listings_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_service_listings_fk";
  DROP INDEX "payload_locked_documents_rels_service_listings_id_idx";
  ALTER TABLE "service_listings_search_terms" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "service_listings" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "service_listings_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_service_listings_v_version_search_terms" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_service_listings_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_service_listings_v_locales" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "service_listings_search_terms" CASCADE;
  DROP TABLE "service_listings" CASCADE;
  DROP TABLE "service_listings_locales" CASCADE;
  DROP TABLE "_service_listings_v_version_search_terms" CASCADE;
  DROP TABLE "_service_listings_v" CASCADE;
  DROP TABLE "_service_listings_v_locales" CASCADE;

  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "service_listings_id";
  DROP TYPE "public"."enum_service_listings_service";
  DROP TYPE "public"."enum_service_listings_unit_price_currency";
  DROP TYPE "public"."enum_service_listings_price_unit";
  DROP TYPE "public"."enum_service_listings_hotel_class";
  DROP TYPE "public"."enum_service_listings_driver";
  DROP TYPE "public"."enum_service_listings_assistance";
  DROP TYPE "public"."enum_service_listings_status";
  DROP TYPE "public"."enum__service_listings_v_version_service";
  DROP TYPE "public"."enum__service_listings_v_version_unit_price_currency";
  DROP TYPE "public"."enum__service_listings_v_version_price_unit";
  DROP TYPE "public"."enum__service_listings_v_version_hotel_class";
  DROP TYPE "public"."enum__service_listings_v_version_driver";
  DROP TYPE "public"."enum__service_listings_v_version_assistance";
  DROP TYPE "public"."enum__service_listings_v_version_status";
  DROP TYPE "public"."enum__service_listings_v_published_locale";`)
}
