import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATA_MODE: z.enum(['demo', 'postgres']).default('demo'),
  CONTENT_MODE: z.enum(['demo', 'cms']).default('demo'),
  HOTELS_SOURCE: z.enum(['catalog', 'supplier']).default('catalog'),
  TOURS_SOURCE: z.enum(['catalog', 'supplier']).default('catalog'),
  CARS_SOURCE: z.enum(['catalog', 'supplier']).default('catalog'),
  VISA_SOURCE: z.enum(['catalog', 'supplier']).default('catalog'),
  BOOKING_MODE: z.enum(['mockoon', 'unconfigured']).default('mockoon'),
  MOCKOON_URL: z.url().default('http://127.0.0.1:4010'),
  DUFFEL_ACCESS_TOKEN: z.string().min(1).optional(),
  DEMO_STAFF_EMAIL: z.email().optional(),
  DEMO_STAFF_PASSWORD: z.string().min(12).max(128).optional(),
  DATABASE_URL: z.string().optional(),
  CMS_URL: z.url().default('http://localhost:3001'),
  PUBLIC_API_URL: z.url().optional(),
  WEB_ORIGINS: z
    .string()
    .default('http://localhost:5173,http://localhost:5174,http://localhost:8081'),
});
export function readConfig(env: NodeJS.ProcessEnv = process.env) {
  const config = schema.parse(env);
  if (config.DATA_MODE === 'postgres' && !config.DATABASE_URL)
    throw new Error('DATABASE_URL is required for PostgreSQL.');
  if (
    config.NODE_ENV === 'production' &&
    ([config.DATA_MODE, config.CONTENT_MODE].includes('demo') || config.BOOKING_MODE === 'mockoon')
  ) {
    throw new Error(
      'Demo modes are disabled in production. Configure PostgreSQL, CMS and disable demo bookings before using production services.',
    );
  }
  if (
    (config.DEMO_STAFF_EMAIL || config.DEMO_STAFF_PASSWORD) &&
    (config.NODE_ENV === 'production' ||
      config.DATA_MODE !== 'demo' ||
      !config.DEMO_STAFF_EMAIL ||
      !config.DEMO_STAFF_PASSWORD)
  )
    throw new Error(
      'Demo staff credentials require demo data, non-production mode and both email/password.',
    );
  const origins = config.WEB_ORIGINS.split(',').map((origin) => new URL(origin.trim()).origin);
  if (config.NODE_ENV === 'production' && origins.some((origin) => !origin.startsWith('https://')))
    throw new Error('Production web origins must use HTTPS.');
  if (
    config.NODE_ENV === 'production' &&
    config.PUBLIC_API_URL &&
    !config.PUBLIC_API_URL.startsWith('https://')
  )
    throw new Error('Production public API URLs must use HTTPS.');
  return { ...config, origins };
}
