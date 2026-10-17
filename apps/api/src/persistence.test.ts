import { randomUUID } from 'node:crypto';
import type { Reservation, ReservationOffer, Trip } from '@travel/contracts';
import { expect, it, vi } from 'vitest';
import { createApp } from './app';
import { createToken, hashToken } from './auth';
import { createPostgresRepository } from './db/postgres-repository';
import type { ReservationProvider } from './integrations/reservations';
import { bookingProvider, demoContent } from './providers';

const databaseUrl = process.env.TEST_DATABASE_URL;
it.skipIf(!databaseUrl)(
  'persists sessions, offers and reservations across restarts with atomic deduplication and cancellation',
  async () => {
    if (!databaseUrl) return;
    let repository = createPostgresRepository(databaseUrl);
    const offer: ReservationOffer = {
      id: randomUUID(),
      supplierId: 'mockoon',
      supplierOfferId: 'hotel-city',
      service: 'hotels',
      title: { en: 'Hotel', fr: 'Hôtel' },
      description: { en: 'Breakfast', fr: 'Petit-déjeuner' },
      total: { amount: 1900000, currency: 'ETB' },
      expiresAt: '2099-01-01T00:00:00.000Z',
      segments: [],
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
    const supplier: ReservationProvider = {
      id: 'mockoon',
      search: async () => [offer],
      revalidate: async (o) => o,
      book: vi.fn(async (_o, c) => ({ id: c.operationId, reference: 'WF-PERSIST' })),
      cancel: vi.fn(async () => {}),
    };
    const makeApp = () =>
      createApp({
        repository,
        reservations: supplier,
        content: demoContent,
        provider: bookingProvider('unconfigured'),
        origins: [],
      });
    let app = makeApp();
    let token = '';
    const guestToken = createToken();
    const call = (path: string, method = 'GET', data?: unknown) =>
      app.request(`/v1${path}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'X-Client': 'mobile',
          'X-Guest-Token': guestToken,
          Authorization: `Bearer ${token}`,
        },
        ...(data ? { body: JSON.stringify(data) } : {}),
      });
    try {
      const email = `${randomUUID()}@example.test`;
      const created = await call('/trips', 'POST', {
        destinationSlug: 'kyoto',
        startDate: '2099-10-01',
        travellers: 3,
        locale: 'en',
      });
      expect(created.status).toBe(201);
      const trip = (await created.json()) as Trip;
      await call(`/trips/${trip.id}`, 'PATCH', { notes: 'Survives a restart.' });
      await call('/offers/search', 'POST', offer.search);
      await repository.close();
      repository = createPostgresRepository(databaseUrl);
      app = makeApp();
      expect((await call('/auth/me')).status).toBe(401);
      expect(await (await call(`/trips/${trip.id}`)).json()).toMatchObject({
        userId: null,
        notes: 'Survives a restart.',
      });
      expect((await call(`/offers/${offer.id}`)).status).toBe(200);
      const signup = await call('/auth/register', 'POST', {
        name: 'Persistence Test',
        email,
        password: 'postgres-test-password',
      });
      expect(signup.status).toBe(201);
      const session = await signup.json();
      token = session.token;
      expect(await repository.trips({ guestHash: hashToken(guestToken) })).toEqual([]);
      expect(
        await repository.saveTrip(
          { ...trip, notes: 'Stale guest write' },
          { guestHash: hashToken(guestToken) },
        ),
      ).toBe(false);
      expect(
        await repository.offer(offer.id, { guestHash: hashToken(guestToken) }),
      ).toBeUndefined();
      expect(await (await call(`/trips/${trip.id}`)).json()).toMatchObject({
        userId: session.user.id,
      });
      expect((await call('/auth/me')).status).toBe(200);
      expect(await (await call(`/trips/${trip.id}`)).json()).toMatchObject({
        notes: 'Survives a restart.',
      });
      expect(await (await call(`/offers/${offer.id}`)).json()).toMatchObject({ id: offer.id });
      const input = {
        operationId: randomUUID(),
        offerId: offer.id,
        expectedTotal: offer.total,
        contactName: 'Persistence Test',
        email,
        phone: '+251911123456',
        passengers: [],
      };
      const responses = await Promise.all(
        Array.from({ length: 6 }, () => call('/reservations', 'POST', input)),
      );
      expect(responses.every((r) => r.ok)).toBe(true);
      const bookings = await Promise.all(responses.map((r) => r.json() as Promise<Reservation>));
      expect(new Set(bookings.map((b) => b.id)).size).toBe(1);
      expect(supplier.book).toHaveBeenCalledTimes(1);
      await repository.close();
      repository = createPostgresRepository(databaseUrl);
      app = makeApp();
      expect(await (await call(`/reservations/${input.operationId}`)).json()).toMatchObject({
        status: 'confirmed',
        reference: 'WF-PERSIST',
      });
      expect(
        await (await call('/reservations', 'POST', { ...input, operationId: randomUUID() })).json(),
      ).toMatchObject({ id: input.operationId });
      expect(supplier.book).toHaveBeenCalledTimes(1);
      const cancellations = await Promise.all(
        Array.from({ length: 4 }, () =>
          call(`/reservations/${input.operationId}/cancel`, 'POST', {}),
        ),
      );
      expect(cancellations.some((r) => r.ok)).toBe(true);
      expect(supplier.cancel).toHaveBeenCalledTimes(1);
      expect(await (await call('/reservations')).json()).toMatchObject([{ status: 'cancelled' }]);
      expect(await repository.reservations(randomUUID())).toEqual([]);
      expect((await call('/staff/reservations')).status).toBe(403);
      await repository.grantAgent(email);
      expect((await call('/staff/reservations')).status).toBe(200);
      await call('/auth/logout', 'POST', {});
      expect((await call('/auth/me')).status).toBe(401);
      expect((await call(`/trips/${trip.id}`)).status).toBe(404);
    } finally {
      await repository.close();
    }
  },
);
