import { expect, it, vi } from 'vitest';
import { createDuffelShoppingProvider } from './duffel';

const raw = {
  id: 'off_test123',
  live_mode: false,
  expires_at: '2099-01-01T00:00:00.000Z',
  total_amount: '450.25',
  total_currency: 'USD',
  passengers: [{ id: 'pas_1' }],
  slices: [
    {
      segments: [
        {
          origin: { iata_code: 'ADD' },
          destination: { iata_code: 'LHR' },
          departing_at: '2099-04-01T10:00:00',
          arriving_at: '2099-04-01T14:00:00',
          operating_carrier: { name: 'Ethiopian Airlines' },
          operating_carrier_flight_number: '700',
        },
      ],
    },
  ],
};
it('maps the official Duffel v2 shopping envelope and keeps credentials on the server', async () => {
  const fetcher = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({ data: { offers: [raw] } }))
    .mockResolvedValueOnce(Response.json({ data: raw }));
  const supplier = createDuffelShoppingProvider('test-token', fetcher);
  const offers = await supplier.search({
    origin: 'ADD',
    destination: 'LHR',
    departureDate: '2099-04-01',
    returnDate: '2099-04-08',
    adults: 1,
    cabin: 'economy',
  });
  expect(offers[0]).toMatchObject({
    id: 'off_test123',
    total: { amount: '450.25', currency: 'USD' },
    passengerIds: ['pas_1'],
    live: false,
  });
  const [url, options] = fetcher.mock.calls[0] ?? [];
  expect(url).toBe('https://api.duffel.com/air/offer_requests?return_offers=true');
  expect(new Headers(options?.headers).get('Duffel-Version')).toBe('v2');
  expect(new Headers(options?.headers).get('Authorization')).toBe('Bearer test-token');
  expect(JSON.parse(String(options?.body))).toMatchObject({
    data: {
      slices: [
        { origin: 'ADD', destination: 'LHR', departure_date: '2099-04-01' },
        { origin: 'LHR', destination: 'ADD', departure_date: '2099-04-08' },
      ],
      passengers: [{ type: 'adult' }],
    },
  });
  expect(await supplier.getOffer('off_test123')).toEqual(offers[0]);
  expect(fetcher.mock.calls[1]?.[0]).toBe('https://api.duffel.com/air/offers/off_test123');
});
it('fails closed for expired offers, malformed data and supplier errors', async () => {
  const fetcher = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(
      Response.json({ data: { ...raw, expires_at: '2000-01-01T00:00:00.000Z' } }),
    )
    .mockResolvedValueOnce(Response.json({ data: { id: 'broken' } }))
    .mockResolvedValueOnce(Response.json({ secret: 'must not escape' }, { status: 401 }));
  const supplier = createDuffelShoppingProvider('test-token', fetcher);
  await expect(supplier.getOffer('off_test123')).rejects.toMatchObject({ code: 'offer_expired' });
  await expect(supplier.getOffer('off_test123')).rejects.toMatchObject({
    code: 'supplier_unavailable',
  });
  await expect(supplier.getOffer('off_test123')).rejects.toMatchObject({
    code: 'supplier_unavailable',
    message: 'Unable to retrieve this flight offer.',
  });
});
