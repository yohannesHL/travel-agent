# Self-hosting

The scaffold uses ordinary Node processes, PostgreSQL and static files. Production infrastructure is not provisioned by this repository. Use a reverse proxy with HTTPS and a managed process supervisor, or adapt these commands to your container platform.

## Build

```sh
pnpm install --frozen-lockfile
pnpm bootstrap
pnpm check
pnpm build:cms
pnpm build:mobile
```

`bootstrap` is a local convenience. In a deployment, inject secrets from your hosting platform instead. Never bake `.env` files, database credentials or `PAYLOAD_SECRET` into client assets. `VITE_API_URL` and `EXPO_PUBLIC_API_URL` are public API URLs and must be set at build/export time. The CMS build needs a valid `PAYLOAD_SECRET` and `DATABASE_URL` configuration but does not query the database while building.

## New production database

Set the real `DATABASE_URL` for API and CMS. Apply the application and CMS migrations before starting services:

```sh
pnpm db:migrate
NODE_ENV=production pnpm --filter @travel/cms migrate
```

Create the first administrator in a controlled bootstrap run with `CMS_ADMIN_EMAIL` and `CMS_ADMIN_PASSWORD`. `NODE_ENV=production pnpm cms:seed` also installs the sample destinations; replace or unpublish them before launch. Remove bootstrap credentials from service environments afterwards. Do not seed into an unknown database.

The CMS dev schema push mechanism is not a production migration strategy. Use a fresh database for the initial production migration, and back up before applying future schema changes. The committed CMS migration builds only CMS tables in `public`; application tables use `travel`.

## Services

| Service | Production invocation | Required configuration |
| --- | --- | --- |
| API | `NODE_ENV=production pnpm --filter @travel/api start` | `DATA_MODE=postgres`, `CONTENT_MODE=cms`, `BOOKING_MODE=unconfigured`, `DATABASE_URL`, `CMS_URL`, HTTPS `WEB_ORIGINS` |
| CMS | `NODE_ENV=production pnpm --filter @travel/cms start` | random 32+ character `PAYLOAD_SECRET`, `DATABASE_URL`, public HTTPS `CMS_URL` |
| Web | Serve `apps/web/dist` | SPA fallback to `index.html`; build with public HTTPS `VITE_API_URL` |
| Staff | Serve `apps/staff/dist` on a separate staff hostname | SPA fallback; build with public HTTPS `VITE_API_URL`; add staff origin to `WEB_ORIGINS` |
| Native | EAS or local Expo native build | public HTTPS API URL, owned app identifiers, signing credentials and assets |

The application deliberately rejects demo modes under `NODE_ENV=production`. With `BOOKING_MODE=unconfigured`, catalogue, itinerary and existing booking history remain available; new supplier search/checkout/cancellation fail closed. Staff quote routes are retired. No live issuing/payment provider is implemented. Mockoon is a local development dependency and must not be exposed as a production supplier.

The CMS uses Next.js only for its admin and REST endpoints. Run `next start` through the workspace script. Keep the whole workspace and installed production/runtime dependencies when running these commands. If you later enable Next.js standalone output for a container, use its generated server entry point instead.

## Persistent state and operations

- Back up PostgreSQL and test restoration. Keep the CMS and API migration histories intact.
- Mount a persistent directory at `apps/cms/media`, or configure a Payload storage adapter for your object store. Media is publicly readable and must not contain passports or private traveller documents.
- Put API and web on the same site, e.g. `app.example.com`, `staff.example.com` and `api.example.com`, for browser session cookies. Restrict `WEB_ORIGINS` to the exact frontend origins.
- Configure a real Payload email adapter before using staff password recovery. The development default only logs mail. Customer email flows are still unimplemented.
- Run authentication rate limiting at the gateway or in a shared store before horizontally scaling the API.
- Use the `/health` endpoint for application/database readiness, plus separate CMS, storage and provider monitoring.
- Public landing pages are currently client-rendered. Add prerendering/SSR, per-route metadata and localized sitemap generation for a marketing launch.
- The sample remote photos require network access. Host reviewed assets yourself for a fully self-contained deployment.

`compose.yaml` provides local PostgreSQL only. It is not a production deployment or a backup strategy.
