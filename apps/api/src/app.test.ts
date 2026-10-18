import type { Trip } from '@travel/contracts';
import { describe, expect, it } from 'vitest';
import { createApp } from './app';
import { readConfig } from './config';
import { bookingProvider, demoContent } from './providers';
import { MemoryRepository } from './repository';
import { demoServiceCatalog } from './service-catalog';

function fixture(mode: 'demo' | 'unconfigured' = 'demo') {
  const repository = new MemoryRepository();
  const app = createApp({
    repository,
    content: demoContent,
    provider: bookingProvider(mode),
    origins: ['http://localhost:5173'],
  });
  const call = (path: string, method = 'GET', body?: unknown, token?: string) =>
    app.request(`http://localhost${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'X-Client': 'mobile',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  const register = async (email = 'traveller@example.test') => {
    const response = await call('/v1/auth/register', 'POST', {
      name: 'A Traveller',
      email,
      password: 'a-long-test-password',
    });
    expect(response.status).toBe(201);
    return (await response.json()) as { token: string; user: { id: string } };
  };
  const createTrip = async (token: string) => {
    const response = await call(
      '/v1/trips',
      'POST',
      { destinationSlug: 'bali', startDate: '2099-04-14', travellers: 2, locale: 'en' },
      token,
    );
    expect(response.status).toBe(201);
    return (await response.json()) as Trip;
  };
  return { app, repository, call, register, createTrip };
}

describe('travel API public journeys', () => {
  it('serves CMS images through the configured API URL', async () => {
    const [sampleListing] = await demoServiceCatalog.listings('hotels');
    const [sampleDestination] = await demoContent.destinations('en');
    if (!sampleListing || !sampleDestination) throw new Error('Missing demo fixture content.');
    const cmsListing = {
      ...sampleListing,
      image: { ...sampleListing.image, url: 'http://cms.local/api/media/file/hotels-city.jpg' },
    };
    const cmsDestination = {
      ...sampleDestination,
      image: 'http://cms.local/api/media/file/tours-bali.jpg',
    };
    let fetchedMediaUrl = '';
    const app = createApp({
      repository: new MemoryRepository(),
      content: {
        async destinations() {
          return [cmsDestination];
        },
      },
      provider: bookingProvider('demo'),
      origins: ['https://web.example'],
      serviceCatalog: {
        async listings() {
          return [cmsListing];
        },
      },
      mediaBaseUrl: 'http://cms.local',
      publicApiUrl: 'https://api.example',
      mediaFetch: async (input) => {
        fetchedMediaUrl = String(input);
        return new Response('image-data', { headers: { 'Content-Type': 'image/jpeg' } });
      },
    });

    const listings = await app.request('https://api.example/v1/service-listings?service=hotels');
    expect((await listings.json())[0].image.url).toBe(
      'https://api.example/v1/media/hotels-city.jpg',
    );
    const destinations = await app.request('https://api.example/v1/destinations?locale=en');
    expect((await destinations.json())[0].image).toBe(
      'https://api.example/v1/media/tours-bali.jpg',
    );

    const image = await app.request('https://api.example/v1/media/hotels-city.jpg');
    expect(image.status).toBe(200);
    expect(image.headers.get('content-type')).toBe('image/jpeg');
    expect(image.headers.get('cross-origin-resource-policy')).toBe('cross-origin');
    expect(image.headers.get('cache-control')).toBe('public, max-age=300');
    expect(await image.text()).toBe('image-data');
    expect(fetchedMediaUrl).toBe('http://cms.local/api/media/file/hotels-city.jpg');
  });

  it('returns translated, filtered destinations', async () => {
    const { call } = fixture();
    const response = await call('/v1/destinations?locale=fr&q=Japon&region=asia');
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject([{ slug: 'kyoto', country: 'Japon' }]);
    expect((await call('/v1/destinations?locale=invalid')).status).toBe(400);
  });
  it('rejects invalid trip inputs and invalid browser origins', async () => {
    const { app, call } = fixture();
    expect((await call('/v1/trips', 'POST', {})).status).toBe(400);
    const response = await app.request('/v1/auth/register', {
      method: 'POST',
      headers: { Origin: 'https://evil.example', 'Content-Type': 'application/json' },
      body: '{}',
    });
    expect(response.status).toBe(403);
    expect((await app.request('/v1/auth/register', { method: 'POST', body: '{}' })).status).toBe(
      400,
    );
  });
  it('creates a secure browser cookie without returning the token', async () => {
    const { app } = fixture();
    const response = await app.request('/v1/auth/register', {
      method: 'POST',
      headers: { Origin: 'http://localhost:5173', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Browser User',
        email: 'browser@example.test',
        password: 'long-test-password',
      }),
    });
    expect(response.status).toBe(201);
    expect(response.headers.get('set-cookie')).toContain('HttpOnly');
    expect(response.headers.get('set-cookie')).toContain('SameSite=Lax');
    expect(await response.json()).not.toHaveProperty('token');
  });
  it('hashes credentials, rejects duplicate accounts and revokes sessions on logout', async () => {
    const { register, call, repository } = fixture();
    const { token } = await register();
    expect((await repository.findUser('traveller@example.test'))?.passwordHash).not.toContain(
      'a-long-test-password',
    );
    expect(await (await call('/v1/auth/me', 'GET', undefined, token)).json()).not.toHaveProperty(
      'passwordHash',
    );
    expect(
      (
        await call('/v1/auth/register', 'POST', {
          name: 'Other User',
          email: 'traveller@example.test',
          password: 'a-long-test-password',
        })
      ).status,
    ).toBe(409);
    expect(
      (
        await call('/v1/auth/login', 'POST', {
          email: 'traveller@example.test',
          password: 'wrong-long-password',
        })
      ).status,
    ).toBe(401);
    expect(
      (
        await call('/v1/auth/login', 'POST', {
          email: 'traveller@example.test',
          password: 'a-long-test-password',
        })
      ).status,
    ).toBe(200);
    await call('/v1/auth/logout', 'POST', {}, token);
    expect((await call('/v1/auth/me', 'GET', undefined, token)).status).toBe(401);
  });
  it('rejects past dates, impossible dates and excessive traveller counts', async () => {
    const { register, call } = fixture();
    const { token } = await register();
    for (const input of [
      { startDate: '2000-01-01', travellers: 2 },
      { startDate: '2099-02-30', travellers: 2 },
      { startDate: '2099-01-01', travellers: 13 },
    ]) {
      expect(
        (await call('/v1/trips', 'POST', { destinationSlug: 'bali', ...input }, token)).status,
      ).toBe(400);
    }
  });
  it('enforces trip ownership and preserves itinerary edits', async () => {
    const { register, createTrip, call } = fixture();
    const owner = await register();
    const other = await register('other@example.test');
    const trip = await createTrip(owner.token);
    expect((await call(`/v1/trips/${trip.id}`, 'GET', undefined, other.token)).status).toBe(404);
    expect(
      (await call(`/v1/trips/${trip.id}`, 'PATCH', { notes: 'intrusion' }, other.token)).status,
    ).toBe(404);
    const updated = await call(
      `/v1/trips/${trip.id}`,
      'PATCH',
      { notes: 'Vegetarian meals', userId: 'attacker' },
      owner.token,
    );
    expect(await updated.json()).toMatchObject({ notes: 'Vegetarian meals', userId: trip.userId });
    expect((await call(`/v1/trips/${trip.id}/quote`, 'GET', undefined, owner.token)).status).toBe(
      404,
    );
    expect((await call('/v1/requests', 'POST', {}, owner.token)).status).toBe(404);
  });
  it('fails closed without an active booking supplier', async () => {
    const { register, call } = fixture('unconfigured');
    const { token } = await register();
    expect((await call('/v1/reservations', 'POST', {}, token)).status).toBe(503);
    expect(await (await call('/v1/reservations', 'GET', undefined, token)).json()).toEqual([]);
  });
  it('rejects invalid UUIDs with a client error before querying persistence', async () => {
    const { register, call } = fixture();
    const { token } = await register();
    expect((await call('/v1/trips/not-an-id', 'GET', undefined, token)).status).toBe(400);
  });
  it('refuses demo data and insecure origins in production', () => {
    expect(() => readConfig({ NODE_ENV: 'production' })).toThrow('Demo modes');
    expect(() =>
      readConfig({
        NODE_ENV: 'production',
        DATA_MODE: 'postgres',
        DATABASE_URL: 'postgres://db',
        CONTENT_MODE: 'cms',
        BOOKING_MODE: 'unconfigured',
        WEB_ORIGINS: 'http://example.com',
      }),
    ).toThrow('HTTPS');
  });
});
