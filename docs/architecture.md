# Travel platform scaffold

The approved direction is React + TypeScript for the public website and traveller app, Expo for native mobile, Hono for the application API, and self-hosted Payload CMS with PostgreSQL. “Hugo” in the original brief was clarified to mean Hono. Recon is the repository navigation tool.

## Boundaries

- `apps/web`: Vite, React Router, TanStack Query, react-i18next. Landing, catalogue, destination detail, account, trips, itinerary, service search, checkout and booking screens.
- `apps/mobile`: Expo Router with Services, Explore, Trips, Bookings and Account tabs; shared API contracts and translations, native controls and secure session storage.
- `apps/api`: Hono on Node, validated HTTP inputs, customer authentication, trips, supplier offers and reservations. A repository interface separates the explicit ephemeral demo mode from PostgreSQL persistence.
- `apps/cms`: Payload on Next.js, used only for editorial administration and content APIs. Staff accounts are separate from travellers. Localized destinations, pages, articles and media support drafts and publication access controls.
- `packages/contracts`: Zod schemas and inferred transport types.
- `packages/api-client`: platform-neutral, validated fetch client.
- `packages/i18n`: English/French interface resources and locale-aware currency/date helpers.
- `packages/catalog`: translated demonstration destinations and starter itineraries.
- `packages/design-tokens`: shared semantic colors and spacing.

## Data flow

Web and native clients call Hono. Hono reads published destinations through a content provider: fixtures in explicit demo mode, Payload REST in CMS mode. Application data uses the `travel` PostgreSQL schema; Payload uses `public`. Customer sessions store only hashed random bearer tokens. Browsers use HTTP-only cookies; mobile uses Expo SecureStore and bearer authorization.

Trip creation derives its initial itinerary from the catalogue. Service search and checkout use shared Zod contracts and a normalized supplier adapter. The local adapter calls a real Mockoon HTTP server generated from those contracts. Hono persists owned offers and reservations, validates required flight passports, revalidates totals and prevents duplicate issuance with unique operation/offer constraints. Passport details are not persisted or sent to Mockoon. The interface uses ordinary booking copy at the owner's request; mock mode remains explicit in configuration and is rejected in production.

Mockoon simulates inventory, confirmations and cancellation. An independent Duffel shopping adapter is available for authenticated search/offer retrieval once configured, but does not enable live checkout. Live issuing, payments, verified webhooks and ambiguous-result reconciliation need supplier onboarding and further implementation. See [booking integrations](service-integrations.md).

## Delivery and validation

Ship environment examples, local PostgreSQL Compose configuration, generated application migrations, CMS migration workflow, CI, setup documentation and a provider roadmap. Tests exercise authentication, ownership, dates, passport validation, price validation, idempotency, cancellation and API client error handling. Type-check all apps; build the API, web and CMS; export Expo bundles when the environment supports it. Browser smoke checks cover the principal web journey and responsive layout.

## Scope limits

This is a runnable development foundation, not a live travel seller. Supplier inventory, payments, password recovery, email verification, notifications, live agent/AI integrations, production rate limiting and native store distribution need product-specific implementation and credentials. Marketing pages are currently client-rendered; add prerendering or SSR before SEO-sensitive launch. CMS edits appear through live API fetches; no Hugo build exists.


## Guest browsing

Shopping and itinerary planning work before account creation. Hono uses a hashed guest credential for ownership until login, then transfers offers and drafts into the authenticated account. PostgreSQL migration `0003` permits either a user owner or a guest hash, with a constraint requiring exactly one. Booking records always require an account, and existing ownership, passport validation, price revalidation and idempotency checks still apply. Native clients store guest credentials in SecureStore; browser guest cookies are HttpOnly.
