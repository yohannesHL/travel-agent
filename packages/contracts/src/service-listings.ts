import { z } from 'zod';
import { moneySchema } from './money';
import { localizedTextSchema, offerImageSchema } from './reservations';

export const managedServices = ['hotels', 'tours', 'cars', 'visa'] as const;
export const managedServiceSchema = z.enum(managedServices);
export type ManagedService = z.infer<typeof managedServiceSchema>;
export const servicePriceUnits: Record<ManagedService, readonly string[]> = {
  hotels: ['roomNight', 'booking'],
  cars: ['day', 'booking'],
  tours: ['person', 'booking'],
  visa: ['person', 'booking'],
};
export const serviceListingSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    service: managedServiceSchema,
    title: localizedTextSchema,
    description: localizedTextSchema,
    location: localizedTextSchema,
    image: offerImageSchema,
    unitPrice: moneySchema.optional(),
    priceUnit: z.enum(['roomNight', 'day', 'person', 'booking']),
    searchTerms: z.array(z.string().min(1)).default([]),
    available: z.boolean().default(true),
    capacity: z.number().int().min(1).max(100).default(30),
    hotelClass: z.enum(['any', 'standard', 'premium', 'luxury']).default('any'),
    driver: z.enum(['either', 'withDriver', 'selfDrive']).default('either'),
    assistance: z
      .enum(['visaApplication', 'documentReview', 'documentAssistance'])
      .default('visaApplication'),
    durationDays: z.number().int().min(1).max(90).default(7),
    destinationSlug: z.string().optional(),
    sortOrder: z.number().int().default(0),
  })
  .superRefine((listing, context) => {
    if (!listing.unitPrice && (listing.available || listing.service !== 'tours'))
      context.addIssue({
        code: 'custom',
        path: ['unitPrice'],
        message: 'Enter a price before accepting bookings.',
      });
    if (!servicePriceUnits[listing.service].includes(listing.priceUnit))
      context.addIssue({
        code: 'custom',
        path: ['priceUnit'],
        message: 'Choose a pricing unit for this service.',
      });
  });
export type ServiceListing = z.infer<typeof serviceListingSchema>;

export function listingSearchValues(
  listing: ServiceListing,
  locale: 'en' | 'fr',
): Record<string, string> {
  return {
    listingId: listing.id,
    ...(listing.service === 'cars'
      ? {
          pickup: listing.location[locale],
          dropoff: listing.location[locale],
          driver: listing.driver === 'either' ? 'withDriver' : listing.driver,
        }
      : listing.service === 'visa'
        ? { assistance: listing.assistance }
        : { destination: listing.location[locale] }),
    ...(listing.service === 'hotels' ? { preference: listing.hotelClass } : {}),
    ...(listing.service === 'tours' ? { durationDays: String(listing.durationDays) } : {}),
  };
}
