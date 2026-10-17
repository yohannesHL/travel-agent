import { type ServiceListing, serviceListingSchema } from '@travel/contracts';
import { getDemoDestinations } from './destinations';
import { serviceDiscovery } from './discovery';

// Shared seed data for Payload and the explicitly configured demo content provider.
export function sampleServiceListings(): ServiceListing[] {
  const listings: unknown[] = [];
  for (const service of ['hotels', 'cars', 'visa'] as const) {
    for (const [index, suggestion] of serviceDiscovery[service].suggestions.entries()) {
      const location = suggestion.values.destination ?? suggestion.values.pickup ?? 'Worldwide';
      listings.push({
        id: `${service}-${suggestion.id}`,
        service,
        title: suggestion.title,
        description: suggestion.caption,
        location: { en: location, fr: location },
        image: suggestion.image,
        unitPrice: {
          amount:
            service === 'hotels'
              ? 950000 + index * 300000
              : service === 'cars'
                ? 550000 + index * 150000
                : 250000 + index * 100000,
          currency: 'ETB',
        },
        priceUnit: service === 'hotels' ? 'roomNight' : service === 'cars' ? 'day' : 'booking',
        searchTerms:
          service === 'cars'
            ? ['Addis Ababa', 'Addis-Abeba', 'ADD', 'Bole']
            : service === 'visa'
              ? ['*']
              : [location],
        capacity: service === 'hotels' ? 4 : service === 'cars' ? 6 : 30,
        hotelClass: suggestion.values.preference ?? 'any',
        driver: suggestion.values.driver ?? 'either',
        assistance: suggestion.values.assistance ?? 'visaApplication',
        sortOrder: index,
      });
    }
  }
  const locations: Record<string, string> = {
    bali: 'Bali',
    kyoto: 'Kyoto',
    'italian-riviera': 'Italian Riviera',
    marrakech: 'Marrakech',
    lisbon: 'Lisbon',
    iceland: 'Iceland',
  };
  const french = getDemoDestinations('fr');
  for (const [index, tour] of getDemoDestinations('en').entries()) {
    const translated = french.find((item) => item.slug === tour.slug) ?? tour;
    const location = locations[tour.slug] ?? tour.country;
    listings.push({
      id: `tours-${tour.slug}`,
      service: 'tours',
      title: { en: tour.name, fr: translated.name },
      description: { en: tour.summary, fr: translated.summary },
      location: { en: location, fr: location },
      image: { url: tour.image, alt: { en: tour.imageAlt, fr: translated.imageAlt } },
      unitPrice: tour.price,
      priceUnit: 'person',
      searchTerms: [location, tour.country, translated.country],
      durationDays: tour.durationDays,
      destinationSlug: tour.slug,
      sortOrder: index,
    });
  }
  return listings.map((item) => serviceListingSchema.parse(item));
}
