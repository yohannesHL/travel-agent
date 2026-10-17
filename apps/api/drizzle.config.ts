import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema.ts',
  out: './drizzle',
  schemaFilter: ['travel'],
  dbCredentials: {
    url:
      process.env.DATABASE_URL ??
      'postgresql://travel:local-development-only@localhost:5432/travel',
  },
});
