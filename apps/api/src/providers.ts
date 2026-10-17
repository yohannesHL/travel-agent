import { getDemoDestinations } from '@travel/catalog';
import {
  type Destination,
  destinationSchema,
  type Locale,
  type Money,
  type Trip,
} from '@travel/contracts';
import { z } from 'zod';

export class AppError extends Error {
  constructor(
    public code: string,
    message: string,
    public status: 400 | 401 | 403 | 404 | 409 | 429 | 503 = 400,
  ) {
    super(message);
  }
}
export interface ContentProvider {
  destinations(locale: Locale): Promise<Destination[]>;
}
export const demoContent: ContentProvider = {
  async destinations(locale) {
    return getDemoDestinations(locale);
  },
};
export function cmsContent(baseUrl: string): ContentProvider {
  return {
    async destinations(locale) {
      const results: Destination[] = [];
      try {
        for (let page = 1; page <= 20; page++) {
          const url = new URL('/api/destinations', baseUrl);
          url.search = new URLSearchParams({
            locale,
            'fallback-locale': 'en',
            'where[_status][equals]': 'published',
            limit: '100',
            page: String(page),
            depth: '0',
          }).toString();
          const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
          if (!response.ok) throw new Error(`CMS returned ${response.status}`);
          const data = z
            .object({ docs: z.array(z.unknown()), hasNextPage: z.boolean() })
            .parse(await response.json());
          for (const doc of data.docs) {
            const raw = z
              .object({
                tags: z.array(z.object({ label: z.string() })),
                highlights: z.array(z.object({ label: z.string() })),
              })
              .passthrough()
              .parse(doc);
            results.push(
              destinationSchema.parse({
                ...raw,
                tags: raw.tags.map((tag) => tag.label),
                highlights: raw.highlights.map((highlight) => highlight.label),
              }),
            );
          }
          if (!data.hasNextPage) return results;
        }
        throw new Error('CMS catalogue pagination exceeded the configured limit.');
      } catch (error) {
        console.error(
          'Content provider failed:',
          error instanceof Error ? error.message : 'Unknown error',
        );
        throw new AppError(
          'content_unavailable',
          'Journey information is temporarily unavailable.',
          503,
        );
      }
    },
  };
}

/** Live implementations must also implement reservation, webhook verification and cancellation. */
export interface BookingProvider {
  mode: 'demo' | 'unconfigured';
  quote(trip: Trip, destination: Destination): Money;
}
export function bookingProvider(mode: BookingProvider['mode']): BookingProvider {
  return {
    mode,
    quote: (trip, destination) => ({
      amount: destination.price.amount * trip.travellers,
      currency: destination.price.currency,
    }),
  };
}

export interface PaymentProvider {
  createCheckout(input: {
    bookingId: string;
    total: Money;
    returnUrl: string;
  }): Promise<{ url: string }>;
  verifyWebhook(body: string, signature: string): Promise<{ bookingId: string; paid: boolean }>;
}
export interface NotificationProvider {
  sendBookingConfirmation(input: {
    email: string;
    reference: string;
    locale: Locale;
  }): Promise<void>;
}
