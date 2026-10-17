import { randomUUID } from 'node:crypto';
import type { ReservationOffer, Trip } from '@travel/contracts';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from './app';
import { createToken, hashToken } from './auth';
import { bookingProvider, demoContent } from './providers';
import { MemoryRepository } from './repository';

function fixture() {
  const repository = new MemoryRepository();
  const book = vi.fn(async (_offer, checkout) => ({
    id: checkout.operationId,
    reference: 'AB-TEST',
  }));
  const app = createApp({
    repository,
    content: demoContent,
    provider: bookingProvider('unconfigured'),
    origins: ['http://localhost:5173'],
    reservations: {
      id: 'mockoon',
      search: async (search) => [
        {
          id: randomUUID(),
          service: search.service,
          supplierId: 'mockoon',
          supplierOfferId: 'hotel-city',
          search,
          title: { en: 'Hotel', fr: 'Hôtel' },
          description: { en: 'Breakfast', fr: 'Petit-déjeuner' },
          total: { amount: 100000, currency: 'ETB' },
          expiresAt: '2099-01-01T00:00:00.000Z',
          segments: [],
        },
      ],
      revalidate: async (o) => o,
      book,
      cancel: async () => {},
    },
  });
  const guest = createToken();
  const other = createToken();
  const call = (path: string, method = 'GET', body?: unknown, identity = guest, token?: string) =>
    app.request(`/v1${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'X-Client': 'mobile',
        'X-Guest-Token': identity,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  return { repository, book, app, guest, other, call };
}
const search = {
  service: 'hotels',
  details: {
    destination: 'Addis Ababa',
    checkIn: '2099-04-01',
    checkOut: '2099-04-03',
    guests: 2,
    rooms: 1,
    preference: 'any',
  },
};
const tripInput = { destinationSlug: 'bali', startDate: '2099-04-01', travellers: 2, locale: 'en' };

describe('guest browsing and checkout authentication', () => {
  it('isolates guest offers and editable plans, then transfers them on registration without issuing a booking', async () => {
    const { call, guest, other, book, repository } = fixture();
    const offers = await call('/offers/search', 'POST', search);
    expect(offers.status).toBe(200);
    const [offer] = (await offers.json()) as ReservationOffer[];
    if (!offer) throw new Error('Missing offer');
    const created = await call('/trips', 'POST', tripInput);
    expect(created.status).toBe(201);
    const trip = (await created.json()) as Trip;
    expect(trip.userId).toBeNull();
    expect((await call(`/offers/${offer.id}`)).status).toBe(200);
    expect((await call(`/offers/${offer.id}`, 'GET', undefined, other)).status).toBe(404);
    expect((await call(`/trips/${trip.id}`, 'PATCH', { notes: 'Private draft' })).status).toBe(200);
    expect((await call(`/trips/${trip.id}`, 'GET', undefined, other)).status).toBe(404);
    expect((await call(`/trips/${trip.id}`, 'PATCH', { notes: 'Intrusion' }, other)).status).toBe(
      404,
    );
    expect(await (await call('/trips', 'GET', undefined, other)).json()).toEqual([]);
    expect((await call('/reservations', 'POST', {})).status).toBe(401);
    expect((await call('/reservations')).status).toBe(401);
    expect((await call('/staff/reservations')).status).toBe(401);
    const signup = await call('/auth/register', 'POST', {
      name: 'Guest Traveller',
      email: 'guest@example.test',
      password: 'guest-test-password',
    });
    const session = await signup.json();
    expect(signup.status).toBe(201);
    expect(book).not.toHaveBeenCalled();
    expect(
      await (await call(`/trips/${trip.id}`, 'GET', undefined, other, session.token)).json(),
    ).toMatchObject({ userId: session.user.id, notes: 'Private draft' });
    expect((await call(`/offers/${offer.id}`, 'GET', undefined, other, session.token)).status).toBe(
      200,
    );
    expect((await call(`/offers/${offer.id}`)).status).toBe(404);
    expect(await repository.trips({ guestHash: hashToken(guest) })).toEqual([]);
    expect(
      await repository.saveTrip(
        { ...trip, notes: 'Stale guest write' },
        { guestHash: hashToken(guest) },
      ),
    ).toBe(false);
    expect((await repository.trip(trip.id, session.user.id))?.notes).toBe('Private draft');
    const booked = await call(
      '/reservations',
      'POST',
      {
        operationId: randomUUID(),
        offerId: offer.id,
        expectedTotal: offer.total,
        contactName: 'Guest Traveller',
        email: 'guest@example.test',
        phone: '+251911123456',
        passengers: [],
      },
      other,
      session.token,
    );
    expect(booked.status).toBe(201);
    expect(book).toHaveBeenCalledTimes(1);
  });
  it('keeps drafts after a failed login and transfers them after a successful login', async () => {
    const { call, guest, other } = fixture();
    await call(
      '/auth/register',
      'POST',
      {
        name: 'Returning Traveller',
        email: 'returning@example.test',
        password: 'returning-test-password',
      },
      other,
    );
    const trip = (await (await call('/trips', 'POST', tripInput)).json()) as Trip;
    expect(
      (
        await call('/auth/login', 'POST', {
          email: 'returning@example.test',
          password: 'incorrect-password',
        })
      ).status,
    ).toBe(401);
    expect((await call(`/trips/${trip.id}`)).status).toBe(200);
    const session = await (
      await call('/auth/login', 'POST', {
        email: 'returning@example.test',
        password: 'returning-test-password',
      })
    ).json();
    expect((await call(`/trips/${trip.id}`, 'GET', undefined, other, session.token)).status).toBe(
      200,
    );
    expect((await call(`/trips/${trip.id}`, 'GET', undefined, guest)).status).toBe(404);
  });
  it('uses HttpOnly browser guest cookies and rejects cross-origin or malformed guest writes', async () => {
    const { app, call } = fixture();
    const response = await app.request('/v1/trips', {
      method: 'POST',
      headers: { Origin: 'http://localhost:5173', 'Content-Type': 'application/json' },
      body: JSON.stringify(tripInput),
    });
    expect(response.status).toBe(201);
    const cookie = response.headers.get('set-cookie') ?? '';
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Lax');
    const header = cookie.split(';')[0] ?? '';
    expect(
      (
        await app.request('/v1/trips', {
          method: 'POST',
          headers: { Cookie: header, 'Content-Type': 'application/json' },
          body: JSON.stringify(tripInput),
        })
      ).status,
    ).toBe(403);
    expect((await call('/trips', 'GET', undefined, 'invalid-guest-token')).status).toBe(400);
  });
});
