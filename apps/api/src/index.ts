import { randomUUID } from 'node:crypto';
import { serve } from '@hono/node-server';
import { createApp } from './app';
import { hashPassword } from './auth';
import { readConfig } from './config';
import { createPostgresRepository } from './db/postgres-repository';
import { createCatalogProvider } from './integrations/catalog';
import { createDuffelShoppingProvider } from './integrations/duffel';
import { createMockoonProvider } from './integrations/mockoon';
import { reservationProviders } from './integrations/reservations';
import { bookingProvider, cmsContent, demoContent } from './providers';
import { MemoryRepository } from './repository';
import { cmsServiceCatalog, demoServiceCatalog } from './service-catalog';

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
const serviceCatalog =
  config.CONTENT_MODE === 'cms' ? cmsServiceCatalog(config.CMS_URL) : demoServiceCatalog;
const supplier =
  config.BOOKING_MODE === 'mockoon' ? createMockoonProvider(config.MOCKOON_URL) : undefined;
const catalog = supplier ? createCatalogProvider(serviceCatalog, supplier) : undefined;
const app = createApp({
  repository,
  serviceCatalog,
  reservations:
    supplier && catalog
      ? reservationProviders(
          {
            flights: supplier,
            hotels: config.HOTELS_SOURCE === 'catalog' ? catalog : supplier,
            tours: config.TOURS_SOURCE === 'catalog' ? catalog : supplier,
            cars: config.CARS_SOURCE === 'catalog' ? catalog : supplier,
            visa: config.VISA_SOURCE === 'catalog' ? catalog : supplier,
          },
          [supplier, catalog],
        )
      : undefined,
  flightShopping: config.DUFFEL_ACCESS_TOKEN
    ? createDuffelShoppingProvider(config.DUFFEL_ACCESS_TOKEN)
    : undefined,
  content: config.CONTENT_MODE === 'cms' ? cmsContent(config.CMS_URL, serviceCatalog) : demoContent,
  provider: bookingProvider('unconfigured'),
  origins: config.origins,
  production: config.NODE_ENV === 'production',
  mediaBaseUrl: config.CONTENT_MODE === 'cms' ? config.CMS_URL : undefined,
  publicApiUrl: config.PUBLIC_API_URL,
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
