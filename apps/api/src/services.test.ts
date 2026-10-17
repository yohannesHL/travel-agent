import { randomUUID } from 'node:crypto';
import {
  type Reservation,
  type ReservationCheckout,
  type ReservationOffer,
  type ReservationSearch,
  reservationSearchSchema,
} from '@travel/contracts';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from './app';
import type { ReservationProvider } from './integrations/reservations';
import { bookingProvider, demoContent } from './providers';
import { MemoryRepository } from './repository';

const search: ReservationSearch = {
  service: 'flights',
  details: {
    journeyType: 'return',
    origin: 'ADD',
    destination: 'LHR',
    departureDate: '2099-04-01',
    returnDate: '2099-04-10',
    travellers: 1,
    cabin: 'economy',
  },
};
const offer: ReservationOffer = {
  id: randomUUID(),
  service: 'flights',
  supplierId: 'mockoon',
  supplierOfferId: 'flight-morning',
  title: { en: 'Flight', fr: 'Vol' },
  description: { en: 'Baggage included', fr: 'Bagage inclus' },
  total: { amount: 6400000, currency: 'ETB' },
  expiresAt: '2099-01-01T00:00:00.000Z',
  search,
  segments: [],
};
const checkout = (id = offer.id): ReservationCheckout => ({
  operationId: randomUUID(),
  offerId: id,
  expectedTotal: offer.total,
  contactName: 'Test Traveller',
  email: 'customer@example.test',
  phone: '+251911123456',
  passengers: [
    {
      id: 'passenger-1',
      givenName: 'Test',
      familyName: 'Traveller',
      dateOfBirth: '1990-02-01',
      nationality: 'ET',
      gender: 'm',
      passportNumber: 'EP1234567',
      passportIssuingCountry: 'ET',
      passportExpiry: '2099-06-01',
    },
  ],
});
async function fixture() {
  const repository = new MemoryRepository();
  const provider: ReservationProvider = {
    id: 'mockoon',
    search: vi.fn(async () => [structuredClone(offer)]),
    revalidate: vi.fn(async (o) => o),
    book: vi.fn(async (_o, c) => ({ id: c.operationId, reference: 'WF-ABC123' })),
    cancel: vi.fn(async () => {}),
  };
  const app = createApp({
    repository,
    reservations: provider,
    content: demoContent,
    provider: bookingProvider('unconfigured'),
    origins: [],
  });
  const call = (path: string, method = 'GET', body?: unknown, token?: string) =>
    app.request(`/v1${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'X-Client': 'mobile',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  const signup = async (email: string) =>
    (await (
      await call('/auth/register', 'POST', {
        name: 'Test User',
        email,
        password: 'a-strong-test-password',
        role: 'agent',
      })
    ).json()) as { token: string; user: { id: string; role: string } };
  const owner = await signup('customer@example.test');
  const other = await signup('other@example.test');
  await repository.saveOffers(owner.user.id, [structuredClone(offer)]);
  return { repository, provider, call, owner, other };
}
describe('direct reservations', () => {
  it('validates search dates, airports and counts', () => {
    expect(reservationSearchSchema.safeParse(search).success).toBe(true);
    for (const details of [
      { ...search.details, returnDate: undefined },
      { ...search.details, origin: 'Addis Ababa' },
      { ...search.details, travellers: 10 },
      { ...search.details, departureDate: '2000-01-01' },
    ])
      expect(reservationSearchSchema.safeParse({ service: 'flights', details }).success).toBe(
        false,
      );
  });
  it('rejects missing/expired passports and requires one distinct passport per passenger before supplier calls', async () => {
    const { call, owner, provider } = await fixture();
    const input = checkout();
    for (const passengers of [
      [],
      [{ ...input.passengers[0], passportNumber: '' }],
      [{ ...input.passengers[0], passportExpiry: '2000-01-01' }],
      [{ ...input.passengers[0], passportExpiry: '2099-04-05' }],
    ])
      expect(
        (await call('/reservations', 'POST', { ...input, passengers }, owner.token)).status,
      ).toBe(400);
    expect(provider.book).not.toHaveBeenCalled();
  });
  it('enforces ownership and agent permissions at every boundary', async () => {
    const { call, owner, other } = await fixture();
    expect(owner.user.role).toBe('traveller');
    expect((await call(`/offers/${offer.id}`, 'GET', undefined, other.token)).status).toBe(404);
    expect((await call('/reservations', 'POST', checkout(), other.token)).status).toBe(404);
    const response = await call('/reservations', 'POST', checkout(), owner.token);
    expect(response.status).toBe(201);
    const booking = (await response.json()) as Reservation;
    expect((await call(`/reservations/${booking.id}`, 'GET', undefined, other.token)).status).toBe(
      404,
    );
    expect((await call(`/reservations/${booking.id}/cancel`, 'POST', {}, other.token)).status).toBe(
      404,
    );
    expect((await call('/staff/reservations', 'GET', undefined, other.token)).status).toBe(403);
    expect(await (await call('/reservations', 'GET', undefined, other.token)).json()).toEqual([]);
    expect((await call('/offers/search', 'POST', search)).status).toBe(200);
    expect((await call('/reservations', 'POST', checkout())).status).toBe(401);
  });
  it('issues once for concurrent submits, retries and new operation keys for the same offer; stores no passports', async () => {
    const { call, owner, provider, repository } = await fixture();
    const input = checkout();
    const responses = await Promise.all(
      Array.from({ length: 6 }, () => call('/reservations', 'POST', input, owner.token)),
    );
    expect(responses.every((r) => r.ok)).toBe(true);
    expect(provider.book).toHaveBeenCalledTimes(1);
    const retry = await call(
      '/reservations',
      'POST',
      { ...input, operationId: randomUUID() },
      owner.token,
    );
    expect((await retry.json()).id).toBe(input.operationId);
    expect(provider.book).toHaveBeenCalledTimes(1);
    const stored = JSON.stringify(await repository.reservation(input.operationId));
    expect(stored).not.toContain('EP1234567');
    expect(stored).not.toContain('passport');
    expect(stored).not.toContain('1990-02-01');
    expect(
      (await call(`/reservations/${input.operationId}/cancel`, 'POST', {}, owner.token)).status,
    ).toBe(200);
    await call(`/reservations/${input.operationId}/cancel`, 'POST', {}, owner.token);
    expect(provider.cancel).toHaveBeenCalledTimes(1);
  });
  it('revalidates prices and rejects expired offers without submitting an order', async () => {
    const { call, owner, provider, repository } = await fixture();
    vi.mocked(provider.revalidate).mockResolvedValueOnce({
      ...offer,
      total: { ...offer.total, amount: 1 },
    });
    expect((await call('/reservations', 'POST', checkout(), owner.token)).status).toBe(409);
    expect(
      (
        await call(
          '/reservations',
          'POST',
          { ...checkout(), expectedTotal: { ...offer.total, amount: 1 } },
          owner.token,
        )
      ).status,
    ).toBe(409);
    await repository.saveOffers(owner.user.id, [
      { ...offer, expiresAt: '2000-01-01T00:00:00.000Z' },
    ]);
    expect((await call('/reservations', 'POST', checkout(), owner.token)).status).toBe(409);
    expect(provider.book).not.toHaveBeenCalled();
  });
  it('does not issue again after an ambiguous supplier timeout or accept reused keys for another offer', async () => {
    const { call, owner, provider, repository } = await fixture();
    const input = checkout();
    vi.mocked(provider.book).mockRejectedValueOnce(new Error('timeout'));
    expect(await (await call('/reservations', 'POST', input, owner.token)).json()).toMatchObject({
      status: 'unknown',
    });
    await call('/reservations', 'POST', input, owner.token);
    expect(provider.book).toHaveBeenCalledTimes(1);
    const second = { ...offer, id: randomUUID() };
    await repository.saveOffers(owner.user.id, [second]);
    expect(
      (await call('/reservations', 'POST', { ...input, offerId: second.id }, owner.token)).status,
    ).toBe(409);
  });
  it('books non-flight services without collecting passports', async () => {
    const { call, owner, repository } = await fixture();
    const hotel: ReservationOffer = {
      ...offer,
      id: randomUUID(),
      service: 'hotels',
      search: {
        service: 'hotels',
        details: {
          destination: 'Addis Ababa',
          checkIn: '2099-04-01',
          checkOut: '2099-04-03',
          guests: 2,
          rooms: 1,
          preference: 'any',
        },
      },
    };
    await repository.saveOffers(owner.user.id, [hotel]);
    expect(
      (await call('/reservations', 'POST', { ...checkout(hotel.id), passengers: [] }, owner.token))
        .status,
    ).toBe(201);
  });
});
