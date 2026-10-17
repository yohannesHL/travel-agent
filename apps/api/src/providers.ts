import { getDemoDestinations } from '@travel/catalog';
import {
  type Destination,
  destinationSchema,
  type Locale,
  type Money,
  type ServiceListing,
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
export function cmsContent(
  baseUrl: string,
  tourCatalog?: { listings(service: 'tours'): Promise<ServiceListing[]> },
  fetcher = fetch,
): ContentProvider {
  return {
    async destinations(locale) {
      const results: Destination[] = [];
      try {
        const tours = tourCatalog ? await tourCatalog.listings('tours') : [];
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
          const response = await fetcher(url, { signal: AbortSignal.timeout(5000) });
          if (!response.ok) throw new Error(`CMS returned ${response.status}`);
          const data = z
            .object({ docs: z.array(z.unknown()), hasNextPage: z.boolean() })
            .parse(await response.json());
          for (const doc of data.docs) {
            const raw = z
              .object({
                price: z
                  .object({ amount: z.number().nullish(), currency: z.string().nullish() })
                  .nullish(),
                tags: z.array(z.object({ label: z.string() })),
                highlights: z.array(z.object({ label: z.string() })),
              })
              .passthrough()
              .parse(doc);
            const tour = tours.find((item) => item.destinationSlug === raw.slug);
            results.push(
              destinationSchema.parse({
                ...raw,
                price: raw.price?.amount == null ? undefined : raw.price,
                ...(tour
                  ? {
                      name: tour.title[locale],
                      description: tour.description[locale],
                      image: tour.image.url,
                      imageAlt: tour.image.alt[locale],
                      durationDays: tour.durationDays,
                      price:
                        tour.available && tour.priceUnit === 'person' ? tour.unitPrice : undefined,
                    }
                  : {}),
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
    quote: (trip, destination) => {
      if (!destination.price)
        throw new AppError('offer_expired', 'This tour has no published price.', 409);
      return {
        amount: destination.price.amount * trip.travellers,
        currency: destination.price.currency,
      };
    },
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
