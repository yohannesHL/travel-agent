# Verification · 14 October 2026

Verified locally on Node 24.16.0 and pnpm 10.10.0.

| Check | Result |
| --- | --- |
| Biome formatting and lint | Passed |
| TypeScript across all nine app/shared workspaces | Passed |
| API, client and translation tests | 16 passed |
| PostgreSQL persistence integration | 1 passed against an isolated migrated PostgreSQL database |
| Playwright browser journeys | 4 passed: desktop and 375px phone width |
| Hono production bundle | Built successfully |
| React web production bundle | Built successfully |
| Payload CMS production build | Built successfully |
| CMS initial production migration | Applied successfully to a fresh database |
| CMS seed | English/French destinations and administrator created successfully |
| CMS runtime checks | Localized reads, staff login, private drafts, anonymous read/write restrictions passed |
| Hono → Payload content provider | Returned six French destinations from the running CMS |
| Expo dependency compatibility | Passed `expo install --check` |
| Expo iOS and Android exports | Both Hermes bundles exported successfully |
| Recon | Initialized and queried TypeScript symbols successfully |
| Browser layout checks | No horizontal overflow at 1440×1000, 375×812 or 812×375; sample images loaded |

The browser journey covers registration, destination selection, trip creation, saving/reloading notes, demo booking, cancellation, French language switching and locale persistence. API tests cover passwords/sessions, ownership, input validation, authoritative price calculation, concurrent booking idempotency, cancellation, provider failure, and unsafe browser origins. The PostgreSQL integration test verifies sessions and itineraries after replacing the repository connection and concurrent insert behavior against the unique booking constraint.

Native exports are compilation checks; the app has not been run on a physical iOS/Android device or submitted to either store. Docker's daemon was stopped, so persistence was tested with an isolated local PostgreSQL instance instead of Docker Compose. No live supplier, payment, notification or production hosting integration was exercised.

## Agency service expansion — 14 October 2026

- `pnpm check`: lint, all workspace types, 24 tests including PostgreSQL persistence/concurrency, and web/API production builds passed against a disposable migrated PostgreSQL database.
- Eight Playwright journeys passed across desktop and 375px browser viewports, including request submission/cancellation and staff quote → customer acceptance → manual fulfilment. Logout also removes access to request details.
- CMS production migrations and build passed. Smoke checks verified ETB price persistence, locale content, staff authentication and draft/read/write access restrictions.
- Expo SDK dependency check passed; both iOS and Android bundles exported. No physical device or simulator was exercised.
- Inspected service cards on desktop/mobile and the staff queue visually; no horizontal overflow at 375px.
- Runtime preview continues with explicit ephemeral demo storage. No external supplier, payment, email or document-upload integration was activated. Vite reports a non-blocking main-bundle size warning (about 527 kB / 162 kB gzip).

## Direct booking replacement — 14 October 2026

This supersedes the earlier request/quote workflow verification above.

- `pnpm check` passed: all workspace TypeScript checks, lint, 26 unit/API/Mockoon/Duffel-adapter tests, API and React production builds. One PostgreSQL test is skipped unless a disposable database URL is supplied.
- The PostgreSQL integration test passed separately against a freshly migrated, isolated PostgreSQL 17 database. It exercised sessions/itineraries/offers across restarts, simultaneous submissions, duplicate offer keys, cancellation and staff access.
- Eight Playwright tests passed on desktop and 375px viewports: flight search with two required passports, booking confirmation/reload/history/cancellation, hotels, legacy-route redirects, French localization and itinerary editing.
- Mockoon contract tests start the actual CLI on a temporary loopback port and validate offers, deterministic confirmations and cancellations for all five service types.
- `expo install --check` passed. Both iOS and Android Hermes bundles exported; no physical-device run was performed.
- Checkout and confirmation screenshots were inspected. Final UI cleanup removes leftover demo footer/mobile notes. Full passports are absent from persisted and returned booking records and Mockoon request bodies.
- CMS schema/configuration did not change in this replacement. No real supplier credentials, airline orders, payments or webhook deliveries were exercised. The web build has a non-blocking bundle-size warning (~598 kB, ~183 kB gzip).

## Abay brand and separate staff application — 17 October 2026

- Customer navigation is flight-first and contains no staff entry, including when signed in as an agent. Legacy customer `/staff/*` paths redirect home. `apps/staff` is an independently built Vite app with its own sign-in, role-gated booking queue, search, status filters and customer details.
- Applied the Abay Air & Travel name, navy/ivory/copper shared colors, locally bundled Outfit web typography and aviation mark. The homepage carries flight details through sign-in into automatic search. Public hotels, tours, cars, visas, checkout and itinerary flows remain available. Expo shares the name and colors and leads with flights.
- `pnpm check` passed: lint, all workspace TypeScript checks, 26 unit/API/provider tests and API/customer/staff production builds. One optional PostgreSQL test was skipped; database logic and migrations did not change.
- All 12 Playwright journeys passed across desktop and 375px viewports. Coverage includes persisted flight search through registration, one-way airport swap, required passports, booking history/cancellation, hotel booking, itinerary editing, French localization, separate staff login/logout, rejection of traveller access at the staff API, and removal of customer staff navigation.
- Visually inspected the loaded homepage, French flight results, mobile layouts and staff sign-in. Additional French homepage checks found no horizontal overflow at widths 320, 375, 768, 1024 and 1440px.
- `expo install --check` passed after updating Expo to 57.0.30 and Expo Router to 57.0.28. iOS and Android Hermes exports passed. No physical-device or simulator run was performed.
- Customer and staff preview processes run on `http://127.0.0.1:5186` and `http://127.0.0.1:5187`, using the API on port 4017 and Mockoon on 4010. Default documented development ports remain 5173/5174/4000. The alternate preview ports avoid unrelated local projects.
- The existing non-blocking customer bundle-size warning remains (about 611 kB / 186 kB gzip). Staff builds independently at about 480 kB / 147 kB gzip. No supplier, payment or CMS integration was changed.

## Guest browsing and checkout-only sign-in — 17 October 2026

- Removed sign-in gates from flight/hotel/tour/car/visa searches and itinerary creation/editing in React and Expo. Selecting an offer opens account sign-in only at checkout, then resumes that exact offer. Existing reservations, cancellation and operational staff data remain authenticated.
- Guest offers and itineraries use an opaque credential, hashed for persistence. Browser cookies are HttpOnly; Expo keeps the credential in SecureStore. Successful registration/login transfers guest records into the account. Repository writes verify current ownership so an in-flight guest write cannot modify a transferred trip.
- Reviewed and applied migration `0003_modern_jack_flag` to a new disposable PostgreSQL 17 database. Each offer/trip must have exactly one owner: an account or a guest hash. Existing owned rows are preserved. No live database was migrated.
- `pnpm check` passed with the disposable database: all lint/type checks, 30 tests including PostgreSQL persistence/transfer/concurrent booking checks, and API/customer/staff builds.
- All 14 Playwright journeys passed on desktop and phone viewports, including anonymous flight/hotel search, checkout sign-up with the selected offer retained, required passports, guest itinerary edits across reload and account creation, and separate staff access.
- Expo compatibility check and iOS/Android Hermes exports passed. No physical device was exercised. The preview remains on ports 5186/5187 with API 4017; no live supplier or payment mode was enabled.
