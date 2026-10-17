import { randomUUID } from 'node:crypto';
import { serve } from '@hono/node-server';
import { createApp } from './app';
import { hashPassword } from './auth';
import { readConfig } from './config';
import { createPostgresRepository } from './db/postgres-repository';
import { createDuffelShoppingProvider } from './integrations/duffel';
import { createMockoonProvider } from './integrations/mockoon';
import { bookingProvider, cmsContent, demoContent } from './providers';
import { MemoryRepository } from './repository';

const config = readConfig();
const repository =
  config.DATA_MODE === 'postgres'
    ? createPostgresRepository(config.DATABASE_URL as string)
    : new MemoryRepository();
await repository.ping();
if (config.DEMO_STAFF_EMAIL && config.DEMO_STAFF_PASSWORD)
  await repository.addUser({
    id: randomUUID(),
    email: config.DEMO_STAFF_EMAIL.toLowerCase(),
    name: 'Demo Agent',
    role: 'agent',
    passwordHash: await hashPassword(config.DEMO_STAFF_PASSWORD),
  });
const app = createApp({
  repository,
  reservations:
    config.BOOKING_MODE === 'mockoon' ? createMockoonProvider(config.MOCKOON_URL) : undefined,
  flightShopping: config.DUFFEL_ACCESS_TOKEN
    ? createDuffelShoppingProvider(config.DUFFEL_ACCESS_TOKEN)
    : undefined,
  content: config.CONTENT_MODE === 'cms' ? cmsContent(config.CMS_URL) : demoContent,
  provider: bookingProvider('unconfigured'),
  origins: config.origins,
  production: config.NODE_ENV === 'production',
});
const server = serve({ fetch: app.fetch, port: config.PORT, hostname: '0.0.0.0' }, ({ port }) =>
  console.log(
    `Travel API: http://localhost:${port} (${config.DATA_MODE} data, ${config.BOOKING_MODE} bookings)`,
  ),
);
for (const signal of ['SIGINT', 'SIGTERM'] as const)
  process.on(signal, () =>
    server.close(() => {
      void repository.close().then(() => process.exit(0));
    }),
  );
