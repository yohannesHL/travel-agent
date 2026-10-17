import { sampleServiceListings } from '@travel/catalog';
import {
  type ManagedService,
  managedServiceSchema,
  type ServiceListing,
  serviceListingSchema,
} from '@travel/contracts';
import { z } from 'zod';
import { AppError } from './providers';

export interface ServiceCatalog {
  listings(service: ManagedService): Promise<ServiceListing[]>;
}
export const demoServiceCatalog: ServiceCatalog = {
  async listings(service) {
    return sampleServiceListings().filter(
      (item) => item.service === service && (item.available || service === 'tours'),
    );
  },
};
const localized = z
  .object({ en: z.string().min(1), fr: z.string().nullish() })
  .transform((v) => ({ en: v.en, fr: v.fr || v.en }));
const documentSchema = z
  .object({
    slug: z.string(),
    service: managedServiceSchema,
    _status: z.literal('published'),
    title: localized,
    description: localized,
    location: localized,
    image: z.string().nullish(),
    imageAlt: z.object({ en: z.string().nullish(), fr: z.string().nullish() }).nullish(),
    photo: z
      .object({
        url: z.string().nullish(),
        alt: z.object({ en: z.string().nullish(), fr: z.string().nullish() }).nullish(),
      })
      .nullish(),
    searchTerms: z.array(z.object({ label: z.string() })).nullish(),
    destinationSlug: z.string().nullish(),
    unitPrice: z.object({ amount: z.number().nullish(), currency: z.string().nullish() }).nullish(),
  })
  .passthrough();

export function cmsServiceCatalog(baseUrl: string, fetcher = fetch): ServiceCatalog {
  return {
    async listings(service) {
      const listings: ServiceListing[] = [];
      try {
        for (let page = 1; page <= 20; page++) {
          const url = new URL('/api/service-listings', baseUrl);
          url.search = new URLSearchParams({
            locale: 'all',
            depth: '1',
            limit: '100',
            page: String(page),
            sort: 'sortOrder',
            'where[_status][equals]': 'published',
            ...(service === 'tours' ? {} : { 'where[available][equals]': 'true' }),
            'where[service][equals]': service,
          }).toString();
          const response = await fetcher(url, { signal: AbortSignal.timeout(5000) });
          if (!response.ok) throw new Error('CMS request failed');
          const result = z
            .object({ docs: z.array(z.unknown()), hasNextPage: z.boolean() })
            .parse(await response.json());
          for (const raw of result.docs) {
            const doc = documentSchema.parse(raw);
            const photoUrl = doc.photo?.url ? new URL(doc.photo.url, baseUrl) : undefined;
            if (photoUrl && photoUrl.origin !== new URL(baseUrl).origin)
              throw new Error('Unexpected CMS media origin');
            const altEn = doc.imageAlt?.en || doc.photo?.alt?.en || doc.title.en;
            const item = serviceListingSchema.parse({
              ...doc,
              id: doc.slug,
              unitPrice: doc.unitPrice?.amount == null ? undefined : doc.unitPrice,
              image: {
                url: photoUrl?.href || doc.image,
                alt: { en: altEn, fr: doc.imageAlt?.fr || doc.photo?.alt?.fr || altEn },
              },
              searchTerms: doc.searchTerms?.map((term) => term.label) ?? [],
              destinationSlug: doc.destinationSlug || undefined,
              hotelClass: doc.hotelClass ?? 'any',
              driver: doc.driver ?? 'either',
              assistance: doc.assistance ?? 'visaApplication',
              durationDays: doc.durationDays ?? 7,
            });
            if (item.service === service && (item.available || service === 'tours'))
              listings.push(item);
          }
          if (!result.hasNextPage) return listings;
        }
        throw new Error('CMS catalogue pagination limit exceeded');
      } catch {
        // Never fall back to sample stock when the configured CMS is unavailable.
        throw new AppError(
          'content_unavailable',
          'Service information is temporarily unavailable.',
          503,
        );
      }
    },
  };
}
