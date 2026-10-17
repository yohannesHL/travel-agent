import { type ChildProcess, spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { createServer } from 'node:net';
import { setTimeout } from 'node:timers/promises';
import {
  type ReservationCheckout,
  type ReservationSearch,
  reservationOfferSchema,
  serviceKinds,
} from '@travel/contracts';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { createMockoonProvider } from './mockoon';

let server: ChildProcess;
let baseUrl: string;
beforeAll(async () => {
  const probe = createServer();
  await new Promise<void>((resolve) => probe.listen(0, '127.0.0.1', resolve));
  const address = probe.address();
  if (!address || typeof address === 'string') throw new Error('No test port');
  const port = address.port;
  await new Promise<void>((resolve, reject) => probe.close((e) => (e ? reject(e) : resolve())));
  baseUrl = `http://127.0.0.1:${port}`;
  server = spawn(
    process.execPath,
    [
      'node_modules/@mockoon/cli/bin/run.js',
      'start',
      '--data',
      'mocks/travel.mockoon.json',
      '--port',
      String(port),
      '--disable-log-to-file',
    ],
    { stdio: 'ignore' },
  );
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(`${baseUrl}/health`)).ok) return;
    } catch {}
    await setTimeout(100);
  }
  throw new Error('Mockoon did not start');
}, 15000);
afterAll(async () => {
  if (server && server.exitCode === null) {
    server.kill('SIGTERM');
    await new Promise((resolve) => server.once('exit', resolve));
  }
});
const searches: ReservationSearch[] = [
  {
    service: 'flights',
    details: {
      journeyType: 'return',
      origin: 'ADD',
      destination: 'NBO',
      departureDate: '2099-01-01',
      returnDate: '2099-01-10',
      travellers: 2,
      cabin: 'economy',
    },
  },
  {
    service: 'hotels',
    details: {
      destination: 'Addis Ababa',
      checkIn: '2099-01-01',
      checkOut: '2099-01-03',
      rooms: 1,
      guests: 2,
      preference: 'standard',
    },
  },
  {
    service: 'cars',
    details: {
      pickup: 'ADD',
      dropoff: 'City centre',
      pickupDate: '2099-01-01',
      dropoffDate: '2099-01-02',
      passengers: 2,
      driver: 'withDriver',
    },
  },
  {
    service: 'tours',
    details: { destination: 'Bali', departureDate: '2099-01-01', travellers: 2, durationDays: 7 },
  },
  {
    service: 'visa',
    details: {
      nationality: 'Ethiopia',
      residence: 'Ethiopia',
      destination: 'Kenya',
      departureDate: '2099-01-01',
      assistance: 'documentReview',
      purpose: 'Tourism',
    },
  },
];
it('actual Mockoon responses satisfy shared schemas for all five services and deterministic booking references', async () => {
  const fetcher = vi.fn<typeof fetch>(fetch);
  const provider = createMockoonProvider(baseUrl, fetcher);
  expect(new Set(searches.map((s) => s.service))).toEqual(new Set(serviceKinds));
  for (const search of searches) {
    const offers = await provider.search(search);
    expect(offers.length).toBeGreaterThan(0);
    for (const offer of offers) expect(reservationOfferSchema.safeParse(offer).success).toBe(true);
    const offer = offers[0];
    if (!offer) throw new Error('Missing offer');
    expect((await provider.revalidate(offer)).total).toEqual(offer.total);
    if (search.service === 'hotels') {
      expect(offer.image?.url).toMatch(/^https:\/\/images.unsplash.com\//);
      expect(offer.image?.alt.en).toBeTruthy();
      expect(offer.image?.alt.fr).toBeTruthy();
      expect((await provider.revalidate(offer)).image).toEqual(offer.image);
    }
    const checkout: ReservationCheckout = {
      operationId: randomUUID(),
      offerId: offer.id,
      expectedTotal: offer.total,
      contactName: 'Private Name',
      email: 'private@example.test',
      phone: '+251911123456',
      passengers: [],
    };
    const confirmed = await provider.book(offer, checkout);
    expect(await provider.book(offer, checkout)).toEqual(confirmed);
    const lastBody = String(fetcher.mock.calls.at(-1)?.[1]?.body);
    expect(lastBody).not.toContain('Private Name');
    expect(lastBody).not.toContain('private@example.test');
    expect(lastBody).not.toContain('passport');
    await provider.cancel(checkout.operationId);
  }
});
it('rejects malformed supplier responses and non-loopback URLs', async () => {
  expect(() => createMockoonProvider('https://supplier.example')).toThrow('loopback');
  const provider = createMockoonProvider(
    baseUrl,
    vi.fn<typeof fetch>().mockResolvedValue(Response.json({ not: 'inventory' })),
  );
  await expect(provider.search(searches[0] as ReservationSearch)).rejects.toMatchObject({
    code: 'supplier_unavailable',
  });
});
