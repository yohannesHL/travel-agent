import { randomUUID } from 'node:crypto';
import {
  createTripSchema,
  credentialsSchema,
  localeSchema,
  managedServiceSchema,
  registrationSchema,
  type Trip,
  type User,
  updateTripSchema,
  userSchema,
} from '@travel/contracts';
import { type Context, Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { cors } from 'hono/cors';
import { secureHeaders } from 'hono/secure-headers';
import { ZodError, z } from 'zod';
import { createToken, hashPassword, hashToken, verifyPassword } from './auth';
import { registerFlightRoutes } from './flight-routes';
import type { FlightShoppingProvider } from './integrations/flights';
import type { ReservationProvider, ReservationProviders } from './integrations/reservations';
import { AppError, type BookingProvider, type ContentProvider } from './providers';
import type { Owner, Repository } from './repository';
import { registerReservationRoutes } from './reservation-routes';
import { demoServiceCatalog, type ServiceCatalog } from './service-catalog';

export type Env = {
  Variables: {
    user: User | undefined;
    token: string | undefined;
    guestHash: string | undefined;
    owner: () => Owner;
  };
};
export const owner = (c: Context<Env>) => c.get('owner')();
type Options = {
  repository: Repository;
  content: ContentProvider;
  provider: BookingProvider;
  origins: string[];
  production?: boolean;
  flightShopping?: FlightShoppingProvider;
  reservations?: ReservationProvider | ReservationProviders;
  serviceCatalog?: ServiceCatalog;
  mediaBaseUrl?: string;
  publicApiUrl?: string;
  mediaFetch?: typeof fetch;
};
const SESSION_DAYS = 7;
export const user = (c: Context<Env>) => {
  const value = c.get('user');
  if (!value) throw new AppError('unauthorized', 'Please sign in to continue.', 401);
  return value;
};

const mediaPathPrefix = '/api/media/file/';
const supportedImageTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);

function validMediaFilename(filename: string) {
  return (
    filename.length <= 255 &&
    !filename.includes('/') &&
    !filename.includes('\\') &&
    filename !== '.' &&
    filename !== '..' &&
    /\.(?:jpe?g|png|webp|avif)$/i.test(filename)
  );
}

function rewriteCmsMediaUrls<T>(value: T, cmsBaseUrl: string, apiOrigin: string): T {
  const cmsOrigin = new URL(cmsBaseUrl).origin;
  if (typeof value === 'string') {
    try {
      const asset = new URL(value);
      if (asset.origin !== cmsOrigin || !asset.pathname.startsWith(mediaPathPrefix)) return value;
      const filename = decodeURIComponent(asset.pathname.slice(mediaPathPrefix.length));
      if (!validMediaFilename(filename)) return value;
      return new URL(`/v1/media/${encodeURIComponent(filename)}`, apiOrigin).href as T;
    } catch {
      return value;
    }
  }
  if (Array.isArray(value))
    return value.map((item) => rewriteCmsMediaUrls(item, cmsBaseUrl, apiOrigin)) as T;
  if (value && typeof value === 'object')
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        rewriteCmsMediaUrls(item, cmsBaseUrl, apiOrigin),
      ]),
    ) as T;
  return value;
}

export function createApp({
  repository,
  content,
  provider,
  origins,
  production = false,
  flightShopping,
  reservations,
  serviceCatalog = demoServiceCatalog,
  mediaBaseUrl,
  publicApiUrl,
  mediaFetch = fetch,
}: Options) {
  const app = new Hono<Env>();
  const authAttempts = new Map<string, { count: number; until: number }>();
  let globalAttempts = { count: 0, until: 0 };
  function throttle(email: string) {
    const now = Date.now();
    for (const [key, attempt] of authAttempts) if (attempt.until <= now) authAttempts.delete(key);
    if (globalAttempts.until <= now) globalAttempts = { count: 0, until: now + 60_000 };
    if (++globalAttempts.count > 60)
      throw new AppError('rate_limited', 'Too many authentication attempts.', 429);
    const key = hashToken(email);
    const attempt = authAttempts.get(key) ?? { count: 0, until: now + 15 * 60_000 };
    authAttempts.set(key, attempt);
    if (++attempt.count > 10)
      throw new AppError('rate_limited', 'Too many authentication attempts.', 429);
  }
  app.use('/v1/media/*', async (c, next) => {
    await next();
    c.res.headers.set('Cache-Control', 'public, max-age=300');
    c.res.headers.set('Cross-Origin-Resource-Policy', 'cross-origin');
  });
  app.use('*', secureHeaders());
  app.use(
    '*',
    cors({
      origin: (origin) => (origins.includes(origin) ? origin : ''),
      credentials: true,
      allowHeaders: ['Content-Type', 'Authorization', 'X-Client', 'X-Guest-Token'],
      allowMethods: ['GET', 'POST', 'PATCH', 'OPTIONS'],
    }),
  );
  app.use(
    '*',
    bodyLimit({
      maxSize: 64 * 1024,
      onError: (c) =>
        c.json({ error: { code: 'body_too_large', message: 'Request body is too large.' } }, 413),
    }),
  );
  app.use('*', async (c, next) => {
    c.header('Cache-Control', 'no-store');
    const origin = c.req.header('Origin');
    if (!['GET', 'HEAD', 'OPTIONS'].includes(c.req.method)) {
      if (origin && !origins.includes(origin))
        throw new AppError('forbidden_origin', 'Origin is not allowed.', 403);
      if (!c.req.header('Content-Type')?.startsWith('application/json'))
        throw new AppError('invalid_input', 'Expected application/json.');
      if (
        (getCookie(c, 'travel_session') || getCookie(c, 'travel_guest')) &&
        !c.req.header('Authorization') &&
        !c.req.header('X-Guest-Token') &&
        !origin
      )
        throw new AppError('forbidden_origin', 'A browser session requires an Origin header.', 403);
    }
    const authorization = c.req.header('Authorization');
    const token = authorization?.startsWith('Bearer ')
      ? authorization.slice(7)
      : getCookie(c, 'travel_session');
    c.set('token', token);
    c.set('user', token ? await repository.sessionUser(hashToken(token)) : undefined);
    let guestToken = c.req.header('X-Guest-Token') ?? getCookie(c, 'travel_guest');
    if (guestToken && !/^[a-f0-9]{64}$/.test(guestToken))
      throw new AppError('invalid_input', 'Invalid guest session.');
    c.set('guestHash', guestToken ? hashToken(guestToken) : undefined);
    c.set('owner', () => {
      const account = c.get('user');
      if (account) return account.id;
      if (!guestToken) {
        guestToken = createToken();
        setCookie(c, 'travel_guest', guestToken, {
          httpOnly: true,
          secure: production,
          sameSite: 'Lax',
          path: '/',
          maxAge: 30 * 86400,
        });
        c.set('guestHash', hashToken(guestToken));
      }
      return { guestHash: hashToken(guestToken) };
    });
    await next();
  });
  app.onError((error, c) => {
    if (error instanceof AppError)
      return c.json({ error: { code: error.code, message: error.message } }, error.status);
    if (error instanceof ZodError || error instanceof SyntaxError)
      return c.json(
        { error: { code: 'invalid_input', message: 'Check the submitted values.' } },
        400,
      );
    console.error('API request failed:', error instanceof Error ? error.message : 'Unknown error');
    return c.json(
      { error: { code: 'internal_error', message: 'An unexpected error occurred.' } },
      500,
    );
  });
  app.notFound((c) =>
    c.json({ error: { code: 'not_found', message: 'Resource not found.' } }, 404),
  );
  app.get('/health', async (c) => {
    await repository.ping();
    return c.json({ status: 'ok', bookingMode: reservations?.id ?? provider.mode });
  });

  if (mediaBaseUrl) {
    app.get('/v1/media/:filename', async (c) => {
      const filename = c.req.param('filename');
      if (!validMediaFilename(filename)) throw new AppError('not_found', 'Image not found.', 404);
      let upstream: Response;
      try {
        upstream = await mediaFetch(
          new URL(`${mediaPathPrefix}${encodeURIComponent(filename)}`, mediaBaseUrl),
          { signal: AbortSignal.timeout(10_000) },
        );
      } catch {
        throw new AppError('content_unavailable', 'Image is temporarily unavailable.', 503);
      }
      if (upstream.status === 404) throw new AppError('not_found', 'Image not found.', 404);
      if (!upstream.ok || !upstream.body)
        throw new AppError('content_unavailable', 'Image is temporarily unavailable.', 503);
      const contentType = upstream.headers.get('content-type')?.split(';', 1)[0]?.toLowerCase();
      if (!contentType || !supportedImageTypes.has(contentType))
        throw new AppError('not_found', 'Image not found.', 404);
      c.header('Content-Type', contentType);
      c.header('Cache-Control', 'public, max-age=300');
      c.header('Cross-Origin-Resource-Policy', 'cross-origin');
      c.header('X-Content-Type-Options', 'nosniff');
      return c.body(upstream.body);
    });
  }

  async function session(c: Context<Env>, account: User, created = false) {
    const guestHash = c.get('guestHash');
    if (guestHash) await repository.claimGuest(guestHash, account.id);
    deleteCookie(c, 'travel_guest', { path: '/', secure: production, sameSite: 'Lax' });
    const token = createToken();
    await repository.addSession(
      hashToken(token),
      account.id,
      new Date(Date.now() + SESSION_DAYS * 86400_000),
    );
    const mobile = c.req.header('X-Client') === 'mobile';
    if (!mobile)
      setCookie(c, 'travel_session', token, {
        httpOnly: true,
        secure: production,
        sameSite: 'Lax',
        path: '/',
        maxAge: SESSION_DAYS * 86400,
      });
    return c.json(
      { user: userSchema.parse(account), ...(mobile ? { token } : {}) },
      created ? 201 : 200,
    );
  }
  app.post('/v1/auth/register', async (c) => {
    const input = registrationSchema.parse(await c.req.json());
    throttle(input.email);
    const account = {
      id: randomUUID(),
      role: 'traveller' as const,
      name: input.name,
      email: input.email,
      passwordHash: await hashPassword(input.password),
    };
    if (!(await repository.addUser(account)))
      throw new AppError('email_taken', 'An account with this email already exists.', 409);
    return session(c, account, true);
  });
  app.post('/v1/auth/login', async (c) => {
    const input = credentialsSchema.parse(await c.req.json());
    throttle(input.email);
    const account = await repository.findUser(input.email);
    // Perform the same KDF for unknown users to reduce account enumeration via timing.
    const valid = await verifyPassword(
      input.password,
      account?.passwordHash ?? `${'0'.repeat(32)}:${'0'.repeat(128)}`,
    );
    if (!account || !valid)
      throw new AppError('invalid_credentials', 'Email or password is incorrect.', 401);
    return session(c, account);
  });
  app.get('/v1/auth/me', (c) => c.json(user(c)));
  app.post('/v1/auth/logout', async (c) => {
    const token = c.get('token');
    if (token) await repository.deleteSession(hashToken(token));
    deleteCookie(c, 'travel_session', { path: '/', secure: production, sameSite: 'Lax' });
    return c.json({ ok: true });
  });
  app.get('/v1/service-listings', async (c) => {
    const service = managedServiceSchema.parse(c.req.query('service'));
    const listings = await serviceCatalog.listings(service);
    return c.json(
      mediaBaseUrl
        ? rewriteCmsMediaUrls(listings, mediaBaseUrl, new URL(publicApiUrl ?? c.req.url).origin)
        : listings,
    );
  });
  app.get('/v1/destinations', async (c) => {
    const locale = localeSchema.parse(c.req.query('locale') ?? 'en');
    const q = (c.req.query('q') ?? '').trim().toLocaleLowerCase(locale);
    const region = z.enum(['europe', 'asia', 'africa']).optional().parse(c.req.query('region'));
    const destinations = await content.destinations(locale);
    const filtered = destinations.filter(
      (item) =>
        (!region || item.region === region) &&
        (!q ||
          `${item.name} ${item.country} ${item.tags.join(' ')}`
            .toLocaleLowerCase(locale)
            .includes(q)),
    );
    return c.json(
      mediaBaseUrl
        ? rewriteCmsMediaUrls(filtered, mediaBaseUrl, new URL(publicApiUrl ?? c.req.url).origin)
        : filtered,
    );
  });
  app.get('/v1/destinations/:slug', async (c) => {
    const locale = localeSchema.parse(c.req.query('locale') ?? 'en');
    const destination = (await content.destinations(locale)).find(
      (item) => item.slug === c.req.param('slug'),
    );
    if (!destination) throw new AppError('not_found', 'Destination not found.', 404);
    return c.json(
      mediaBaseUrl
        ? rewriteCmsMediaUrls(destination, mediaBaseUrl, new URL(publicApiUrl ?? c.req.url).origin)
        : destination,
    );
  });
  app.get('/v1/trips', async (c) => c.json(await repository.trips(owner(c))));
  app.post('/v1/trips', async (c) => {
    const identity = owner(c);
    const input = createTripSchema.parse(await c.req.json());
    if (input.startDate < new Date().toISOString().slice(0, 10))
      throw new AppError('past_date', 'Departure must be today or in the future.');
    const destination = (await content.destinations(input.locale)).find(
      (item) => item.slug === input.destinationSlug,
    );
    if (!destination) throw new AppError('not_found', 'Destination not found.', 404);
    const fr = input.locale === 'fr';
    const trip: Trip = {
      id: randomUUID(),
      userId: typeof identity === 'string' ? identity : null,
      ...input,
      title: destination.name,
      notes: '',
      createdAt: new Date().toISOString(),
      days: Array.from({ length: destination.durationDays }, (_, i) => ({
        day: i + 1,
        title:
          destination.highlights[i] ??
          (fr ? 'Une journée à votre rythme' : 'A day at your own pace'),
        activities: [
          i === 0
            ? fr
              ? 'Arriver, s’installer et explorer les alentours.'
              : 'Arrive, settle in, and explore your surroundings.'
            : fr
              ? 'Gardez du temps pour une suggestion locale.'
              : 'Leave room for a local recommendation.',
        ],
      })),
    };
    await repository.saveTrip(trip, identity);
    return c.json(trip, 201);
  });
  async function ownedTrip(c: Context<Env>) {
    const id = z.uuid().parse(c.req.param('id'));
    const trip = await repository.trip(id, owner(c));
    if (!trip) throw new AppError('not_found', 'Trip not found.', 404);
    return trip;
  }
  app.get('/v1/trips/:id', async (c) => c.json(await ownedTrip(c)));
  app.patch('/v1/trips/:id', async (c) => {
    const trip = await ownedTrip(c);
    const input = updateTripSchema.parse(await c.req.json());
    if (
      input.days &&
      (input.days.length !== trip.days.length || input.days.some((day, i) => day.day !== i + 1))
    )
      throw new AppError(
        'invalid_input',
        'Itinerary days must keep their original count and order.',
      );
    const updated = { ...trip, ...input };
    if (!(await repository.saveTrip(updated, owner(c))))
      throw new AppError('not_found', 'Trip not found.', 404);
    return c.json(updated);
  });
  registerFlightRoutes(app, flightShopping);
  registerReservationRoutes(app, repository, reservations);
  return app;
}
