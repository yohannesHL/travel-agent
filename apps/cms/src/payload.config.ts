import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { postgresAdapter } from '@payloadcms/db-postgres';
import { lexicalEditor } from '@payloadcms/richtext-lexical';
import { buildConfig } from 'payload';
import sharp from 'sharp';
import { Articles, Destinations, Media, Pages, Staff } from './collections';
import { ServiceListings } from './service-listings';

const dirname = path.dirname(fileURLToPath(import.meta.url));
const secret = process.env.PAYLOAD_SECRET;
if (!secret || secret.length < 32 || secret === 'GENERATE_WITH_BOOTSTRAP')
  throw new Error(
    'Set a random PAYLOAD_SECRET of at least 32 characters; run pnpm bootstrap for local setup.',
  );
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required for the CMS.');
export default buildConfig({
  serverURL: process.env.CMS_URL ?? 'http://localhost:3001',
  secret,
  admin: { user: 'staff', importMap: { baseDir: dirname } },
  collections: [Staff, ServiceListings, Destinations, Pages, Articles, Media],
  editor: lexicalEditor(),
  localization: {
    locales: [
      { label: 'English', code: 'en' },
      { label: 'Français', code: 'fr' },
    ],
    defaultLocale: 'en',
    fallback: true,
  },
  db: postgresAdapter({
    pool: { connectionString: process.env.DATABASE_URL },
    push: process.env.NODE_ENV !== 'production',
  }),
  sharp,
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
});
