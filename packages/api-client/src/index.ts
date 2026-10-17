import {
  bookingCapabilitiesSchema,
  type CreateTrip,
  destinationSchema,
  errorSchema,
  type FlightSearch,
  flightOfferSchema,
  type Locale,
  type ManagedService,
  type ReservationCheckout,
  type ReservationSearch,
  reservationOfferSchema,
  reservationSchema,
  serviceListingSchema,
  sessionSchema,
  tripSchema,
  type UpdateTrip,
  userSchema,
} from '@travel/contracts';
import { z } from 'zod';

export class ApiError extends Error {
  constructor(
    public code: string,
    message: string,
    public status: number,
  ) {
    super(message);
  }
}
type Options = {
  baseUrl: string;
  token?: () => string | null | Promise<string | null>;
  mobile?: boolean;
  guestToken?: () => string | Promise<string>;
  fetch?: typeof fetch;
};
export function createApiClient(options: Options) {
  const fetcher = options.fetch ?? fetch;
  async function request<T>(
    path: string,
    schema: z.ZodType<T>,
    init: RequestInit = {},
  ): Promise<T> {
    const headers = new Headers(init.headers);
    headers.set('Content-Type', 'application/json');
    if (options.mobile) headers.set('X-Client', 'mobile');
    const token = await options.token?.();
    if (token) headers.set('Authorization', `Bearer ${token}`);
    const guestToken = await options.guestToken?.();
    if (guestToken) headers.set('X-Guest-Token', guestToken);
    let response: Response;
    try {
      response = await fetcher(`${options.baseUrl.replace(/\/$/, '')}/v1${path}`, {
        ...init,
        headers,
        credentials: options.mobile ? 'omit' : 'include',
        signal: init.signal ?? AbortSignal.timeout(15000),
      });
    } catch {
      throw new ApiError('network_error', 'The server could not be reached.', 0);
    }
    let body: unknown;
    try {
      body = await response.json();
    } catch {
      throw new ApiError(
        'invalid_response',
        'The server returned an invalid response.',
        response.status,
      );
    }
    if (!response.ok) {
      const parsed = errorSchema.safeParse(body);
      throw new ApiError(
        parsed.success ? parsed.data.error.code : 'request_failed',
        parsed.success ? parsed.data.error.message : 'Request failed.',
        response.status,
      );
    }
    const parsed = schema.safeParse(body);
    if (!parsed.success)
      throw new ApiError(
        'invalid_response',
        'The server response did not match the API contract.',
        response.status,
      );
    return parsed.data;
  }
  return {
    serviceListings: (service: ManagedService) =>
      request(`/service-listings?service=${service}`, z.array(serviceListingSchema)),
    bookingCapabilities: () => request('/booking-capabilities', bookingCapabilitiesSchema),
    searchFlights: (input: FlightSearch) =>
      request('/flights/search', z.array(flightOfferSchema), {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    flightOffer: (id: string) =>
      request(`/flights/offers/${encodeURIComponent(id)}`, flightOfferSchema),
    searchOffers: (input: ReservationSearch) =>
      request('/offers/search', z.array(reservationOfferSchema), {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    offer: (id: string) => request(`/offers/${encodeURIComponent(id)}`, reservationOfferSchema),
    reservations: (staff = false) =>
      request(`${staff ? '/staff' : ''}/reservations`, z.array(reservationSchema)),
    reservation: (id: string) =>
      request(`/reservations/${encodeURIComponent(id)}`, reservationSchema),
    reserve: (input: ReservationCheckout) =>
      request('/reservations', reservationSchema, {
        method: 'POST',
        body: JSON.stringify(input),
        signal: AbortSignal.timeout(30000),
      }),
    cancelReservation: (id: string) =>
      request(`/reservations/${encodeURIComponent(id)}/cancel`, reservationSchema, {
        method: 'POST',
        body: '{}',
      }),
    destinations: (locale: Locale, filters: { q?: string; region?: string } = {}) => {
      const query = new URLSearchParams({ locale });
      if (filters.q) query.set('q', filters.q);
      if (filters.region) query.set('region', filters.region);
      return request(`/destinations?${query}`, z.array(destinationSchema));
    },
    destination: (slug: string, locale: Locale) =>
      request(`/destinations/${encodeURIComponent(slug)}?locale=${locale}`, destinationSchema),
    login: (input: { email: string; password: string }) =>
      request('/auth/login', sessionSchema, { method: 'POST', body: JSON.stringify(input) }),
    register: (input: { name: string; email: string; password: string }) =>
      request('/auth/register', sessionSchema, { method: 'POST', body: JSON.stringify(input) }),
    me: () => request('/auth/me', userSchema),
    logout: () =>
      request('/auth/logout', z.object({ ok: z.boolean() }), { method: 'POST', body: '{}' }),
    trips: () => request('/trips', z.array(tripSchema)),
    trip: (id: string) => request(`/trips/${encodeURIComponent(id)}`, tripSchema),
    createTrip: (input: CreateTrip) =>
      request('/trips', tripSchema, { method: 'POST', body: JSON.stringify(input) }),
    updateTrip: (id: string, input: UpdateTrip) =>
      request(`/trips/${encodeURIComponent(id)}`, tripSchema, {
        method: 'PATCH',
        body: JSON.stringify(input),
      }),
  };
}
export type ApiClient = ReturnType<typeof createApiClient>;
