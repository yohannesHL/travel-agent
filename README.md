# Janka Express · travel-agent

A runnable travel platform scaffold: **React + TypeScript + Hono + Expo + i18n + self-hosted Payload CMS**. The web landing page and traveller app share one React application. There is no Hugo dependency.

## Start in two minutes

Requirements: Node **24** (see `.node-version`) and pnpm **10.10.0**. PostgreSQL/Docker is optional for the demo.

```sh
pnpm install
pnpm bootstrap
pnpm dev
```

- Website and traveller app: <http://localhost:5173>
- Staff app: <http://localhost:5174> (separate staff sign-in)
- Hono API health: <http://localhost:4000/health>
- Mockoon supplier API: <http://127.0.0.1:4010/health>

Browse destinations, create and edit itineraries, or search flights, hotels, tours, cars and visa services without an account. Selecting an offer opens checkout without a login redirect. Enter traveller details and review the booking first; sign in or create an account inline before confirming the purchase. The selected offer, entered details and guest plans carry into the account. Flights require passport details at checkout. Existing reservations and staff tools remain private. View or cancel reservations under My bookings. English and French are available in the header. Demo sessions, trips and bookings are held in memory and reset when the API restarts.

The company name, official logo and service scope come from Janka Express’s website and the supplied company profile. The CMS tour catalogue can import the three published Janka packages; hotel names and other service prices remain sample catalogue content. The official tour pages do not publish prices, so imported tours stay browsable with booking disabled until staff enters a price. Travel insurance is an information/contact service; it does not issue policies. Catalogue images use external Unsplash URLs; replace them with your own licensed media before launch. See `docs/branding/janka-official-sources.txt` for content provenance.

## Workspace

```text
apps/
  web/             React, Vite, React Router, TanStack Query
  staff/           Separate React/Vite operations app and staff sign-in
  api/             Hono, customer auth, trips, supplier offers, reservations, PostgreSQL
  mobile/          Expo Router, iOS/Android, SecureStore
  cms/             Payload 3, Next.js admin, editorial REST API
packages/
  contracts/       Zod schemas and inferred TypeScript types
  api-client/      Validated fetch client for web and native
  i18n/            English/French UI resources and formatters
  catalog/         Localized destination and service-listing seeds
  design-tokens/   Shared semantic colors and spacing
```

| Area | Included and working | Extension work |
| --- | --- | --- |
| Web | Responsive landing, search/filter, destination detail, account, trips, itinerary editing, flight/hotel/car/tour/visa-service booking | SSR/prerendering, blog/page rendering, full SEO pipeline |
| Native | Explore, destination planning, trips, notes, account, service search/checkout/cancellation, passport forms, stored sessions | Native date picker, offline sync, push notifications, store branding |
| Identity | Registration/login/logout, scrypt passwords, hashed expiring sessions, HTTP-only browser cookies, native bearer tokens | Verification, password recovery, social sign-in, distributed throttling |
| Content | Localized destinations and hotel/tour/car/visa listings, prices, availability, staff roles, drafts, media, page/article models | Rendering CMS pages/articles in the public apps, production email delivery |
| Commerce | CMS catalogue pricing, retained Mockoon supplier adapter, price validation, passport validation, idempotent reservations and cancellation | Live supplier adapters, ticket issuance, payments/refunds and verified webhooks |
| Persistence | PostgreSQL adapter and committed migrations; independent CMS/application schemas | Backups, monitoring, retention policy and operational scaling |
| Integrations | Content and booking boundaries; payment/notification interfaces | Provider implementations; AI assistant orchestration if desired |

**No live travel is booked and no money is charged.** Mockoon simulates supplier inventory and confirmation. `BOOKING_MODE=unconfigured` disables checkout; production rejects `mockoon`. The interface uses normal booking copy without demo banners. See [booking integration details](docs/service-integrations.md) for schema generation, provider recommendations and activation requirements.

## Official Janka tour catalogue

Run `NODE_ENV=production pnpm cms:import-tours` against the configured CMS database after migration and seeding. This imports **Bahir Dar (6 days)**, **Dubai (5 days)** and **Travel Ethiopia (5 days)** from the official site into Service listings and linked Destinations, with original photos uploaded to Media and English/French content. The importer backs up the existing destination/tour records to a timestamped JSON file in the OS temporary directory, then retains the six known sample destinations and their tour listings as drafts. Other services and custom records are preserved. Rerunning the importer skips existing official records; normal seeding also preserves them and does not resurrect sample tours.

Manage package names, descriptions, photos, duration, capacity and prices in **Travel catalogue → Service listings**. Use **Destinations** for the overview, country, tags and itinerary highlights; linked listing edits appear on the public overview automatically. The published source only provides one itinerary day for Dubai and Travel Ethiopia, and two for Bahir Dar. No further days, inclusions or supplier prices were invented.

To enable purchase, enter the actual amount and currency under **Price & availability**, confirm the charge unit and maximum travellers, then turn on **Accept new bookings** and publish. Empty prices are allowed only for tours with bookings switched off. The API excludes them from offers and revalidates published pricing before purchase. Existing database price columns are nullable, so this validation/display change does not need a database migration. Source snapshot: `apps/cms/src/janka-tours.ts`.

## Mobile

```sh
pnpm dev:mobile
```

Use the Expo CLI to open iOS or Android. For a physical phone, set `EXPO_PUBLIC_API_URL` in `apps/mobile/.env` to your computer's LAN address (for example, `http://192.168.1.20:4000`). Keep the API running and use the same network. Use `http://10.0.2.2:4000` for the standard Android emulator or `http://localhost:4000` for the iOS simulator.

Native tokens are stored in Expo SecureStore. The optional Expo web target uses browser cookies; its origin must appear in `WEB_ORIGINS`. EAS profiles are provided, but you must choose your own package identifiers, add app artwork and configure an EAS project before store builds. Install `expo-dev-client` with `expo install` if using the EAS development-client profile.

## Persist application data

```sh
pnpm db:up
pnpm db:migrate
```

Set `DATA_MODE=postgres` in `apps/api/.env`, then restart `pnpm dev`. If you change the PostgreSQL credentials in the root `.env`, update the `DATABASE_URL` in both API and CMS env files. If port 5432 is occupied, set `POSTGRES_PORT` in the root `.env` and use that port in both database URLs. Application tables live in schema `travel`; CMS tables live in `public`.

For schema changes, edit `apps/api/src/db/schema.ts`, run `pnpm db:generate`, inspect the generated SQL, and run `pnpm db:migrate`. Never use schema push against a production database.

## Self-hosted CMS

1. Run `pnpm bootstrap` and `pnpm db:up`.
2. Set `CMS_ADMIN_EMAIL` and a password of at least 12 characters in `apps/cms/.env`.
3. Run `pnpm cms:seed`. This creates the administrator, six destinations and sample hotel, tour, car-hire and visa/document listings in English and French. It does not overwrite existing content.
4. Run `pnpm dev:cms`, then sign in at <http://localhost:3001/admin>.
5. Set `CONTENT_MODE=cms` and `CMS_URL` in `apps/api/.env` and restart the API. Keep `HOTELS_SOURCE`, `TOURS_SOURCE`, `CARS_SOURCE` and `VISA_SOURCE` set to `catalog` (the default).

Manage listings at `/admin/collections/service-listings`:

1. Choose **Hotel**, **Tour package**, **Car hire** or **Visa & documents**, then enter the listing name.
2. In **Details**, enter the location, inclusions/exclusions and the fields shown for that service.
3. In **Photos**, upload a cover photo or select one from the media library. The photo description supports English and French. Existing HTTPS image links still work; uploads take priority.
4. In **Price & availability**, choose a currency and enter an ordinary amount such as `9500.50`. The system handles minor units internally. Select the charge unit and guest/passenger capacity. Switch off **Accept new bookings** to withdraw a listing.
5. In **Search & display**, add location aliases and display order. The listing reference is generated from its name when left blank. Switch locale to add French copy, save a draft or publish.

Published changes appear in customer searches and are checked again before booking. The staff application includes a **Manage listings** link; set its `VITE_CMS_URL` if the CMS uses a custom address. CMS accounts have their own sign-in.

**Alternative to immediate supplier integration:** use the CMS as the source of truth for hotel and car details, prices and availability. Staff can keep those listings current in **Travel catalogue → Service listings** and publish changes without starting with Duffel or direct supplier APIs. Flights can stay on the configured supplier adapter for now; automate flight offer and price updates in a later phase. CMS-managed catalogue data is staff-maintained and does not guarantee live supplier inventory or handle reservations and payments. Local confirmations still use Mockoon. With `CONTENT_MODE=demo`, the same catalogue uses explicit in-process seed data instead of Payload.

The sample service catalogue contains **4 hotels, 6 tours, 4 car-hire options and 5 visa/document services**. Descriptions reflect the service categories in the supplied Janka Express company profile; property names, prices and availability are illustrative, not contracted supplier inventory. Janka Express is the customer-facing name; Janka Express Travel Agency is the company name. The footer identifies Janka Express Travel Agency and links its confirmed phone and WhatsApp number; Telegram and Facebook remain unlinked until their accounts exist.

Normal seeding never overwrites existing content. To refresh only the known sample listing references after backing up editorial changes, use `CMS_REFRESH_SAMPLE_CONTENT=1 pnpm cms:seed`. Add `CMS_IMPORT_SAMPLE_IMAGES=1` to import the sample photos into the local media library; this requires network access and reuses images already imported. Other listings and existing destinations are preserved.

Published destination edits now feed the React and Expo catalogues through Hono. Drafts and staff records are private. Administrators manage staff accounts and deletions; editors can create, edit and publish content. Media files are public and stored in `apps/cms/media`; uploaded URLs must be reachable by the phone/browser. Service listings select uploads directly; the older Destination collection still accepts HTTPS image URLs. The page/article schemas are ready for future public routes, but those routes are not implemented yet.

Development CMS schema changes are pushed automatically. Initial production migrations are committed under `apps/cms/src/migrations`. For later schema changes use `pnpm --filter @travel/cms migrate:create <name>` and review the migration before applying it. Keep application and CMS migration histories separate.

For production hosting, migration order, HTTPS and storage see [deployment.md](docs/deployment.md). The CMS is ordinary self-hosted Node software; no Payload Cloud account is required.

## Commands and checks

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Start customer web, staff app, Hono API and Mockoon |
| `pnpm dev:mobile` / `pnpm dev:cms` | Start Expo / editorial admin |
| `pnpm check` | Format/lint checks, TypeScript, unit/API tests, API/web/staff builds |
| `pnpm build:cms` | Production CMS build |
| `pnpm build:mobile` | Export iOS and Android JavaScript/Hermes bundles |
| `pnpm test:e2e` | Desktop and 375px browser journeys; install Chromium first |
| `pnpm test:cms` | Start the built CMS, check access/localization, then stop it; requires a seeded test database |
| `pnpm mocks:generate` / `pnpm dev:mocks` | Regenerate schemas/Mockoon environment / start Mockoon alone |
| `pnpm format` | Format source and apply safe lint fixes |
| `pnpm cms:seed` | Bootstrap an administrator and sample content |

```sh
pnpm exec playwright install chromium
pnpm test:e2e

# Optional persistence test; migrate this disposable test database first.
TEST_DATABASE_URL=postgresql://user:password@localhost:5432/travel_test pnpm test
```

Browser tests start isolated web/API/staff servers on ports 5196/4027/5197. Override them with `E2E_WEB_PORT`, `E2E_API_PORT`, and `E2E_STAFF_PORT` when needed.

The default test run skips the PostgreSQL test when `TEST_DATABASE_URL` is absent. CI runs it against its PostgreSQL service. `scripts/smoke-cms.mjs` checks localized published content, administrator login, draft isolation, image uploads, publishing and anonymous access controls against a seeded test CMS; it requires `CMS_URL`, `CMS_ADMIN_EMAIL` and `CMS_ADMIN_PASSWORD` environment variables.

Recon is configured in `.recon.toml`. Use `recon symbols -f <file>`, `recon definition`, and `recon references` for semantic navigation. The local TypeScript language server is a dev dependency; use `pnpm exec recon ...` if it is not otherwise on your PATH.

## Design and API notes

- [Architecture](docs/architecture.md)
- [Implementation plan](docs/implementation-plan.md)
- [API contract and integration boundaries](docs/api.md)
- [Deployment](docs/deployment.md)
- [Verification results](docs/verification.md)

Upstream references: [Hono](https://hono.dev/docs/getting-started/nodejs), [Expo monorepos](https://docs.expo.dev/guides/monorepos/), [Payload installation](https://payloadcms.com/docs/getting-started/installation), [Payload localization](https://payloadcms.com/docs/configuration/localization).

## Full-service booking

The agency is positioned as a licensed air-ticket issuer in Ethiopia, with international issuing partnerships planned. The shared Janka Express identity uses midnight navy, warm ivory and copper, with local Outfit typography on the web.

- `/services`: flights, tours, hotels, car hire and visa/document assistance.
- `/checkout/:offerId`: contact and passenger details; passport information is required for flights.
- `/bookings`: confirmations and cancellation.
- Staff app on port 5174: role-protected booking list, search, status filters and customer details. Customer `/staff` routes redirect to the homepage; there is no staff link in customer navigation.
- `pnpm dev:staff` starts the staff app independently. Configure its `VITE_API_URL` and include its origin in the API’s `WEB_ORIGINS`.
- Expo provides the same search, checkout and booking-history journey.

Run `pnpm db:migrate` when using PostgreSQL; migration `0002` adds offers and reservations with unique operation/offer IDs, and `0003` adds isolated guest ownership and transfer on sign-in. Old request tables remain for historical data; quote/accept/fulfil routes are removed and old request URLs redirect to bookings.

See [booking integrations and staff setup](docs/service-integrations.md). If live supplier connections are added later, options include Duffel for flights, Ethiopian Airlines NDC for a direct channel, Hotelbeds/Expedia Rapid for hotels and CarTrawler for cars. Supplier approval, credentials and payment/ticketing integration are still required for live operation.
