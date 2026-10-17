# Application API

Default origin: `http://localhost:4000`. Writes accept `application/json`, limited to 64 KiB. Errors are `{ "error": { "code": "invalid_input", "message": "..." } }`. Web/Expo translate error codes.

| Method | Path | Description |
| --- | --- | --- |
| GET | `/health` | Database health and configured booking mode |
| POST | `/v1/auth/register` | `{name,email,password}`; always creates a traveller |
| POST | `/v1/auth/login` | Creates a session |
| GET | `/v1/auth/me` | Current customer; 401 without a session |
| POST | `/v1/auth/logout` | Revokes the session |
| GET | `/v1/destinations?locale=en&q=&region=` | Published, translated catalogue |
| GET | `/v1/destinations/:slug?locale=fr` | Destination detail |
| GET | `/v1/service-listings?service=hotels` | Public published, available listings for hotels, tours, cars or visa; English/French copy and unit prices |
| GET / POST | `/v1/trips` | List guest/account itineraries / create without login |
| GET / PATCH | `/v1/trips/:id` | Read/edit the current guest/account itinerary and notes |
| GET | `/v1/booking-capabilities` | Search/checkout support by service |
| POST | `/v1/offers/search` | Guest/account search `{service,details,listingId?}`; returns owned expiring offers |
| GET | `/v1/offers/:id` | Read an owned unexpired offer |
| POST | `/v1/reservations` | Account required; confirm `{operationId,offerId,expectedTotal,contactName,email,phone,passengers}` |
| GET | `/v1/reservations` | List owned reservations |
| GET | `/v1/reservations/:id` | Owned booking detail, never full passports |
| POST | `/v1/reservations/:id/cancel` | Guarded supplier cancellation |
| GET | `/v1/staff/reservations` | All reservations; operational agent role only |

The schemas in `packages/contracts` define exact fields. Money uses integer minor units and an explicit currency; formatting never converts currencies. Flight searches use 3-letter airport codes, 1–9 travellers and one-way/return dates. Other services have their own shared search fields. Visa booking confirms the agency's assistance service, not a visa decision.

For catalogue-backed services, `listingId` restricts the search to the selected published listing. Hono calculates hotel room/nights, car rental days, tour/visa per-person or flat booking totals, checks capacity and matching filters, and re-reads availability and price before confirmation. Unpublishing or disabling a selected listing prevents a new booking. `HOTELS_SOURCE`, `TOURS_SOURCE`, `CARS_SOURCE` and `VISA_SOURCE` select catalogue or supplier search independently. Existing reservations continue to resolve their stored provider identity for cancellation.

Flight checkout requires one distinct valid passport per traveller, names, nationality, birth date, issuing country, expiry and gender. Other services use the lead contact without passport collection. Client prices are compared with the stored offer and revalidated supplier price. Expired/changed offers return 409. Missing passport/invalid fields return 400. Cross-customer reads/writes return 404; unauthenticated purchase/private-history access returns 401; non-agent staff access returns 403.

Reservation states: `processing`, `confirmed`, `unknown`, `cancelling`, `cancelled`. The operation is persisted before the supplier call. Unique operation/offer IDs suppress simultaneous and repeated submissions. A network timeout may happen after a supplier has accepted the order; `unknown` never automatically retries issuance. Production requires supplier retrieval/reconciliation and crash recovery. Full passport data is not stored, returned in booking records or forwarded to the local mock server. No charges are made.

Mockoon's internal endpoints are documented in `mocks/openapi.json` and implemented by `mocks/travel.mockoon.json`; only Hono talks to them. Run `pnpm mocks:generate` to regenerate from the shared schemas. No public unverified webhook endpoint exists.

The old `/v1/requests`, `/v1/staff/requests`, `/v1/trips/:id/quote` and trip-based `/v1/bookings` endpoints have been retired. Historical data is retained in its original tables. Web/Expo request URLs redirect to booking history.

## Optional Duffel shopping adapter

`DUFFEL_ACCESS_TOKEN` enables public shopping with `POST /v1/flights/search` and `GET /v1/flights/offers/:id`. Those routes use the official Duffel v2 envelope and are independent of Mockoon checkout. `POST /v1/flights/book` fails closed before collecting passport details; no live issuer or payment integration is activated. This preserves the distinction between a shopping credential and authority to issue/charge.

## Sessions and content

Browser fetches use `credentials: 'include'`. Allowed origins come from `WEB_ORIGINS`; unsafe cross-origin writes are rejected. Cookie writes require a valid Origin. Use the same registrable domain for web/API with `SameSite=Lax` cookies; production requires HTTPS.

Guest browsing uses an opaque 256-bit credential: a 30-day HttpOnly `travel_guest` cookie in browsers, or `X-Guest-Token` stored in Expo SecureStore on native devices. Only its SHA-256 hash is stored alongside guest offers and itineraries. Guest drafts have `userId: null`; knowledge of another offer/trip UUID does not grant access. Successful login/registration transfers those records to the account, atomically in PostgreSQL, and rotates the guest credential. Stale guest writes cannot modify a transferred itinerary. Checkout, reservations and staff routes still require an account. Apply migration `0003` before running this version with PostgreSQL.

Native login/register requests use `X-Client: mobile` to receive a bearer token; subsequent calls use `Authorization: Bearer <token>`. Tokens expire after seven days, are hashed in persistence and stored in Expo SecureStore. Payload editorial accounts are separate from operational customer/agent roles.

The content provider reads translated fixtures or published Payload records. CMS failures produce a 503 rather than falling back silently to fixtures. Payload contains editorial content only, never booking/passport records. Before public live operation, add distributed abuse controls, account verification/recovery, production monitoring and supplier/payment readiness described in [service integrations](service-integrations.md).
