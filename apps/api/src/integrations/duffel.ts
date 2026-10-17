import { type FlightOffer, flightOfferSchema } from '@travel/contracts';
import { z } from 'zod';
import { AppError } from '../providers';
import type { FlightShoppingProvider } from './flights';

const rawOffer = z.object({
  id: z.string(),
  live_mode: z.boolean(),
  expires_at: z.string(),
  total_amount: z.string(),
  total_currency: z.string(),
  passengers: z.array(z.object({ id: z.string() })),
  slices: z.array(
    z.object({
      segments: z.array(
        z.object({
          origin: z.object({ iata_code: z.string() }),
          destination: z.object({ iata_code: z.string() }),
          departing_at: z.string(),
          arriving_at: z.string(),
          operating_carrier: z.object({ name: z.string() }),
          operating_carrier_flight_number: z.string(),
        }),
      ),
    }),
  ),
});
function normalize(value: unknown): FlightOffer {
  const offer = rawOffer.parse(value);
  return flightOfferSchema.parse({
    id: offer.id,
    provider: 'duffel',
    live: offer.live_mode,
    expiresAt: offer.expires_at,
    total: { amount: offer.total_amount, currency: offer.total_currency },
    passengerIds: offer.passengers.map((p) => p.id),
    segments: offer.slices.flatMap((s) =>
      s.segments.map((segment) => ({
        origin: segment.origin.iata_code,
        destination: segment.destination.iata_code,
        departingAt: segment.departing_at,
        arrivingAt: segment.arriving_at,
        carrier: segment.operating_carrier.name,
        flightNumber: segment.operating_carrier_flight_number,
      })),
    ),
  });
}
export function createDuffelShoppingProvider(
  token: string,
  fetcher: typeof fetch = fetch,
): FlightShoppingProvider {
  async function call(path: string, data?: unknown) {
    let response: Response;
    try {
      response = await fetcher(`https://api.duffel.com${path}`, {
        method: data ? 'POST' : 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          'Duffel-Version': 'v2',
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        ...(data ? { body: JSON.stringify({ data }) } : {}),
        signal: AbortSignal.timeout(25000),
      });
    } catch {
      throw new AppError(
        'supplier_unavailable',
        'Flight availability is temporarily unavailable.',
        503,
      );
    }
    if (!response.ok)
      throw new AppError(
        response.status === 404 || response.status === 410
          ? 'offer_expired'
          : 'supplier_unavailable',
        'Unable to retrieve this flight offer.',
        response.status === 404 || response.status === 410 ? 409 : 503,
      );
    try {
      return z.object({ data: z.unknown() }).parse(await response.json()).data;
    } catch {
      throw new AppError('supplier_unavailable', 'Invalid supplier response.', 503);
    }
  }
  return {
    id: 'duffel',
    async search(input) {
      const slices = [
        {
          origin: input.origin,
          destination: input.destination,
          departure_date: input.departureDate,
        },
      ];
      if (input.returnDate)
        slices.push({
          origin: input.destination,
          destination: input.origin,
          departure_date: input.returnDate,
        });
      const data = await call('/air/offer_requests?return_offers=true', {
        slices,
        passengers: Array.from({ length: input.adults }, () => ({ type: 'adult' })),
        cabin_class: input.cabin,
      });
      try {
        return z
          .object({ offers: z.array(z.unknown()) })
          .parse(data)
          .offers.map(normalize)
          .filter((offer) => Date.parse(offer.expiresAt) > Date.now());
      } catch {
        throw new AppError('supplier_unavailable', 'Invalid supplier response.', 503);
      }
    },
    async getOffer(id) {
      const data = await call(`/air/offers/${encodeURIComponent(id)}`);
      let offer: FlightOffer;
      try {
        offer = normalize(data);
      } catch {
        throw new AppError('supplier_unavailable', 'Invalid supplier response.', 503);
      }
      if (Date.parse(offer.expiresAt) <= Date.now())
        throw new AppError('offer_expired', 'Search again for current fares.', 409);
      return offer;
    },
  };
}
