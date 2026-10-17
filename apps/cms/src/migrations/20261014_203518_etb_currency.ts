import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_destinations_price_currency" ADD VALUE 'ETB';
  ALTER TYPE "public"."enum__destinations_v_version_price_currency" ADD VALUE 'ETB';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "destinations" ALTER COLUMN "price_currency" SET DATA TYPE text;
  ALTER TABLE "destinations" ALTER COLUMN "price_currency" SET DEFAULT 'GBP'::text;
  DROP TYPE "public"."enum_destinations_price_currency";
  CREATE TYPE "public"."enum_destinations_price_currency" AS ENUM('GBP', 'EUR', 'USD');
  ALTER TABLE "destinations" ALTER COLUMN "price_currency" SET DEFAULT 'GBP'::"public"."enum_destinations_price_currency";
  ALTER TABLE "destinations" ALTER COLUMN "price_currency" SET DATA TYPE "public"."enum_destinations_price_currency" USING "price_currency"::"public"."enum_destinations_price_currency";
  ALTER TABLE "_destinations_v" ALTER COLUMN "version_price_currency" SET DATA TYPE text;
  ALTER TABLE "_destinations_v" ALTER COLUMN "version_price_currency" SET DEFAULT 'GBP'::text;
  DROP TYPE "public"."enum__destinations_v_version_price_currency";
  CREATE TYPE "public"."enum__destinations_v_version_price_currency" AS ENUM('GBP', 'EUR', 'USD');
  ALTER TABLE "_destinations_v" ALTER COLUMN "version_price_currency" SET DEFAULT 'GBP'::"public"."enum__destinations_v_version_price_currency";
  ALTER TABLE "_destinations_v" ALTER COLUMN "version_price_currency" SET DATA TYPE "public"."enum__destinations_v_version_price_currency" USING "version_price_currency"::"public"."enum__destinations_v_version_price_currency";`)
}
