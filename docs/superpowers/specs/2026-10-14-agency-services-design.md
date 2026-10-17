# Archived design: staff-managed requests and quotes

Superseded by the owner’s direct-booking decision. See [current booking integrations](../../service-integrations.md). This file preserves the earlier design only.

The owner approved staff-managed requests and quotes first. Wayfarer remains the sample brand. The agency is a licensed air-ticket issuer in Ethiopia; international issuing partnerships are planned, not active. No license number, accreditation, supplier or partner is invented.

## Experience

The landing page introduces flights, tours, hotels, car hire, and visa/document assistance. Each has a tailored request form available on web and Expo, with account ownership, contact details, dates and service requirements. Tour requests can originate from an existing package. Customers track requests, review itemised scope/terms and a total quote, accept a current quote, or cancel before acceptance. Visa forms collect enquiry details only, not document uploads or passport numbers.

A separate web staff queue supports review, quoting, cancellation and manual fulfilment with a reference and explanation. Staff roles are provisioned by an operator; public registration always creates a traveller. Payload editorial roles do not grant operational access.

## Contracts and persistence

Shared Zod contracts validate service-specific details, dates, quantities, quote amounts and transitions. Hono owns request operations. PostgreSQL stores request JSON with a revision for atomic compare-and-swap; memory implements the same behavior for demos. Client-generated UUIDs make submission retries idempotent. Quotes have explicit expiry and are immutable after acceptance. Revision checks prevent accepting a superseded quote or overwriting another staff action. Every transition appends a customer-visible history entry.

## Boundaries

Acceptance is approval for staff to arrange fulfilment. It never charges a card, reserves inventory or issues a ticket. Manual fulfilment requires a real external reference supplied by staff; visa fulfilment refers to assistance, never a guarantee of visa approval. Existing sample itineraries and demo bookings remain labelled demonstrations. Live integrations, payments, private document storage, outbound messaging and international partner onboarding are future work.

## Verification

Test all service validations, ownership, staff authorization, expiry, stale revisions, duplicate submissions and the customer-to-agent lifecycle. Exercise persistence and concurrent writes against a disposable migrated PostgreSQL database. Test customer request submission and tracking in desktop/mobile browsers, then check TypeScript, builds, Expo dependency compatibility and native exports. Keep English and French copy complete.

## Extensibility clarification

The owner additionally requested quick changes when automated APIs are introduced. Supplier ports and a validated registry isolate vendor APIs from the clients and the workflow. Routing is per service and per operation (quote, fulfil, cancel), so automated flight quotations can coexist with manual issuance. The current runtime stays manual. A future adapter integration includes durable operation/outbox persistence, stable idempotency keys, verified webhook event deduplication and sandbox tests; it does not require replacing customer screens or shared request contracts.
