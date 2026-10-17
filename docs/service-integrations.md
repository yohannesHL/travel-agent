# Booking integrations

The active flow is search → select → contact/passenger details → confirm → booking history. The previous staff quote/accept/fulfil flow and its HTTP routes have been removed. Historical request/bookings tables are retained; old request URLs redirect to booking history. Historical quotes are never converted to reservations.

## Local supplier API

Run `pnpm dev` to start React, Hono and **Mockoon 9.9.0**. No supplier credentials are needed. `BOOKING_MODE=mockoon` and `MOCKOON_URL=http://127.0.0.1:4010` activate the local adapter. Run `pnpm dev:mocks` separately if starting the other services individually.

- `packages/contracts/src/reservations.ts`: search, offers, checkout, confirmations, inventory and supplier booking schemas shared by web, Expo, Hono and Mockoon.
- `mocks/generate.ts`: validates the sample inventory, generates `mocks/openapi.json` from Zod, and builds `mocks/travel.mockoon.json` for the actual Mockoon CLI/desktop. Run `pnpm mocks:generate` after contract/fixture changes. OpenAPI documents the normalized boundary, not a claim of wire compatibility with Duffel or Hotelbeds. Cross-field business constraints remain enforced by Hono.
- `apps/api/src/integrations/reservations.ts`: supplier port for search, immediate price/availability validation, booking and cancellation.
- `apps/api/src/integrations/mockoon.ts`: sample inventory adapter. Prices use integer minor units and explicit currencies; flight fares scale by traveller count, cabin and legs; hotels by rooms/nights; cars by rental days; tours by traveller count. Sample inventory does not represent actual airline schedules, hotel stock, pricing or supplier coverage.
- `apps/api/src/reservation-routes.ts`: authenticated API, owned offers, price confirmation, passport validation, persisted operations, duplicate suppression and customer cancellation.

Mockoon is loopback-only, cannot be used in production mode, does not proxy upstream, and is launched without transaction/file logging. Confirmation references and availability are simulated; no payment is collected, no PNR is created with an airline, and no ticket is issued. Per owner preference, screens use normal booking copy without extra demo banners or implementation notes. Keep this environment private until real supplier/payment integrations are completed.

Flights require one passport per traveller (number, issuing country, expiry, nationality, birth date, names and gender). Hono validates the details before submitting. Full passport details are neither persisted nor logged; Mockoon receives only operation ID, product ID, service, total and traveller count. Public booking records contain passenger names, never identity-document data. Payload media is public and must not receive traveller documents.

## Idempotency and failure recovery

Persist the operation before calling a supplier. Both repositories enforce unique operation IDs and unique selected offer IDs. Repeated or concurrent submissions return the existing booking instead of issuing again. Before submitting, Hono revalidates the selected offer and checks the displayed total against the supplier amount. Expired/changed offers require a new search.

A timeout after submission produces `unknown`, which never retries issuance automatically. A crashed worker can leave `processing`/`cancelling`; production must add durable reconciliation/worker recovery against supplier order history. Cancellation uses an atomic status transition; uncertain cancellation also requires reconciliation. Do not add blanket network retries to order creation. A new search creates a new offer and can create another booking intentionally.

## Back-office service catalogue

Hotels, tours, car hire and visa/document assistance default to catalogue-backed discovery and pricing. Payload's **Travel catalogue → Service listings** collection controls localized descriptions, images, location aliases, unit prices, service filters, capacity, ordering and published availability. React and Expo use the public Hono `/v1/service-listings` endpoint. Set `CONTENT_MODE=cms` to read Payload; `demo` reads the shared seed catalogue. An unavailable CMS returns an error rather than silently replacing staff prices with sample stock.

`HOTELS_SOURCE`, `TOURS_SOURCE`, `CARS_SOURCE` and `VISA_SOURCE` accept `catalog` (default) or `supplier`. The Mockoon hotel adapter and inventory remain intact; setting `HOTELS_SOURCE=supplier` restores supplier search/pricing. Flight shopping is unchanged. The `catalog.ts` adapter handles published listing filters and pricing, then delegates confirmation/cancellation to the configured fulfilment adapter. In this local environment that adapter is Mockoon, so catalogue availability is editorial availability, not an allocated room/vehicle inventory or live reservation system.

Offers persist their provider identity. The registry routes searches by service and routes existing offers/reservations by the saved identity, allowing source changes without misrouting cancellation. New live adapters can replace the fulfilment boundary or serve a service directly; retain old adapters while their bookings remain active.

Migration `20261017_024045_service_listings` adds the catalogue, translations, draft versions and document-lock relationships. Apply reviewed CMS migrations before running the updated production build. Seed inserts missing slugs only and preserves existing editorial changes. Operational bookings and traveller data remain in Hono.

## Live provider choices

Start with **Duffel** for multi-airline flights. Its official [Ethiopian Airlines page](https://duffel.com/flights/airlines/ethiopian-airlines) lists Ethiopian content through Travelport. This recommendation does not assume the agency currently uses Duffel or guarantee onboarding/ETB settlement. The existing `duffel.ts` adapter supports authenticated search and fresh-offer retrieval only; it is inactive without a server-side `DUFFEL_ACCESS_TOKEN`. Those routes are separate from the Mockoon checkout, so adding a shopping token cannot silently turn on ticket issuance.

Use [Ethiopian Airlines NDC](https://ndc-doc.ethiopianairlines.com/faqs/help-and-contacts) as an additional direct channel once the agency establishes its agreement and test access. Its [ticketing endpoint](https://ndc-doc.ethiopianairlines.com/Airshopping/airdocissue-%28ticketing%29) documents passenger identity data and ticket issuance. If the agency already has a GDS agreement, investigate that platform's agency API first (Travelport, Amadeus Enterprise or Sabre).

Hotels: [Hotelbeds Booking API](https://developer.hotelbeds.com/documentation/hotels/booking-api/workflow/) or [Expedia Rapid](https://developers.expediagroup.com/rapid/lodging?locale=en_US). Cars: [CarTrawler](https://corporate.cartrawler.com/en-gb/our-proposition/connect-technology/). Tours: agency-managed inventory or a booking-enabled Viator partnership. Visa/document assistance remains the agency's service; [IATA Timatic AutoCheck](https://www.iata.org/en/services/compliance/timatic/autocheck/) supplies travel-document rules, not visa approval or government issuance. See [accommodation/ground API research](booking-apis-accommodation-ground.md) for eligibility and workflow details.

## Switching suppliers

1. Obtain sandbox access and confirm commercial eligibility, route/inventory coverage, settlement currency and issuing authority. Never put credentials in web/Expo bundles.
2. Implement the normalized supplier port. Route by service and persist the selected supplier on the offer. Reuse the existing checkout and booking-history clients. Model provider-specific requirements in shared schemas when needed.
3. Add customer payment authorization, server-side fare reconciliation and a durable outbox. A reservation/PNR is not necessarily an issued ticket; extend the domain with explicit ticketing/payment/refund states and actual ticket documents. See [Duffel orders](https://duffel.com/docs/api/v2/orders). No live issuing adapter or payment processor is activated by this scaffold.
4. Implement supplier-specific idempotency or reference lookup/reconciliation. Verify webhooks over the raw body using the provider's signature scheme and replay window; persist unique event IDs. There is deliberately no public webhook endpoint accepting unverified JSON.
5. Test expiry, price changes, insufficient availability, ambiguous responses, partial issuance, ownership, duplicate submissions, cancellations/refunds and replayed/out-of-order events in the supplier sandbox before enabling live mode.

CMS remains editorial content management; Hono owns operational bookings and passenger workflows. For live passports, add encrypted storage only if operationally required, private access controls, retention and audit trails.

## Staff access

The separate `apps/staff` application at `http://localhost:5174` lists reservations and contact details for operational agents. Start it with `pnpm dev:staff` (also included in `pnpm dev`). It uses its own login screen and the role-protected `/v1/staff/reservations` endpoint. Customer `/staff` routes redirect home and customer navigation contains no staff link. Registration always creates a traveller, regardless of any submitted role. Payload editors are separate accounts.

For PostgreSQL, register the staff account then run `STAFF_EMAIL=agent@your-agency.example pnpm staff:grant`. For an ephemeral local agent, set `DEMO_STAFF_EMAIL` and `DEMO_STAFF_PASSWORD` (12+ characters) in the ignored API environment file. Production rejects these demo credentials.

## Verification

`pnpm check` includes unit/API tests and an actual ephemeral Mockoon process with schema validation. `pnpm test:e2e` exercises desktop and narrow-screen flight checkout with required passports, hotels, booking history, cancellation, localization and old-URL redirects. PostgreSQL tests require `TEST_DATABASE_URL` pointing only at a disposable migrated database.
