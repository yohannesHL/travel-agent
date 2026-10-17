import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "service_listings" ALTER COLUMN "service" SET DEFAULT 'hotels';
  ALTER TABLE "service_listings" ALTER COLUMN "capacity" SET DEFAULT 2;
  ALTER TABLE "_service_listings_v" ALTER COLUMN "version_service" SET DEFAULT 'hotels';
  ALTER TABLE "_service_listings_v" ALTER COLUMN "version_capacity" SET DEFAULT 2;
  ALTER TABLE "service_listings" ADD COLUMN "photo_id" integer;
  ALTER TABLE "_service_listings_v" ADD COLUMN "version_photo_id" integer;
  ALTER TABLE "service_listings" ADD CONSTRAINT "service_listings_photo_id_media_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_service_listings_v" ADD CONSTRAINT "_service_listings_v_version_photo_id_media_id_fk" FOREIGN KEY ("version_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "service_listings_photo_idx" ON "service_listings" USING btree ("photo_id");
  CREATE INDEX "_service_listings_v_version_version_photo_idx" ON "_service_listings_v" USING btree ("version_photo_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "service_listings" DROP CONSTRAINT "service_listings_photo_id_media_id_fk";

  ALTER TABLE "_service_listings_v" DROP CONSTRAINT "_service_listings_v_version_photo_id_media_id_fk";

  DROP INDEX "service_listings_photo_idx";
  DROP INDEX "_service_listings_v_version_version_photo_idx";
  ALTER TABLE "service_listings" ALTER COLUMN "service" DROP DEFAULT;
  ALTER TABLE "service_listings" ALTER COLUMN "capacity" SET DEFAULT 30;
  ALTER TABLE "_service_listings_v" ALTER COLUMN "version_service" DROP DEFAULT;
  ALTER TABLE "_service_listings_v" ALTER COLUMN "version_capacity" SET DEFAULT 30;
  ALTER TABLE "service_listings" DROP COLUMN "photo_id";
  ALTER TABLE "_service_listings_v" DROP COLUMN "version_photo_id";`)
}
