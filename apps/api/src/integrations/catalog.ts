import { randomUUID } from 'node:crypto';
import {
  type ReservationOffer,
  type ReservationSearch,
  type ServiceListing,
  travellerCount,
} from '@travel/contracts';
import { AppError } from '../providers';
import type { ServiceCatalog } from '../service-catalog';
import type { ReservationProvider } from './reservations';

const normalize = (value: string) =>
  value
    .normalize('NFKD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
function matches(item: ServiceListing, input: ReservationSearch) {
  if (
    input.service === 'flights' ||
    !item.available ||
    !item.unitPrice ||
    item.service !== input.service
  )
    return false;
  if (input.listingId && item.id !== input.listingId) return false;
  const location = input.service === 'cars' ? input.details.pickup : input.details.destination;
  const terms = [...Object.values(item.location), ...item.searchTerms].map(normalize);
  if (
    !item.searchTerms.includes('*') &&
    !terms.some(
      (term) => term && (normalize(location).includes(term) || term === normalize(location)),
    )
  )
    return false;
  const count =
    input.service === 'hotels'
      ? Math.ceil(input.details.guests / input.details.rooms)
      : travellerCount(input);
  if (count > item.capacity) return false;
  if (
    input.service === 'hotels' &&
    input.details.preference !== 'any' &&
    item.hotelClass !== 'any' &&
    input.details.preference !== item.hotelClass
  )
    return false;
  if (input.service === 'cars' && item.driver !== 'either' && item.driver !== input.details.driver)
    return false;
  if (input.service === 'visa' && item.assistance !== input.details.assistance) return false;
  if (input.service === 'tours' && item.durationDays !== input.details.durationDays) return false;
  return true;
}
function total(item: ServiceListing, input: ReservationSearch) {
  if (!item.unitPrice)
    throw new AppError('offer_expired', 'This option has no published price.', 409);
  const d = input.details as Record<string, string | number>;
  const days = (start: string, end: string) =>
    Math.max(1, Math.round((Date.parse(String(d[end])) - Date.parse(String(d[start]))) / 86400000));
  const units =
    item.priceUnit === 'roomNight' && input.service === 'hotels'
      ? days('checkIn', 'checkOut') * input.details.rooms
      : item.priceUnit === 'day' && input.service === 'cars'
        ? days('pickupDate', 'dropoffDate')
        : item.priceUnit === 'person'
          ? travellerCount(input)
          : 1;
  const amount = item.unitPrice.amount * units;
  if (!Number.isSafeInteger(amount))
    throw new AppError('invalid_input', 'Price is outside the supported range.');
  return { amount, currency: item.unitPrice.currency };
}

/** Catalog pricing is separate from fulfilment. The local environment retains Mockoon fulfilment. */
export function createCatalogProvider(
  catalog: ServiceCatalog,
  fulfilment: ReservationProvider,
): ReservationProvider {
  const id = `catalog-${fulfilment.id}`;
  const provider: ReservationProvider = {
    id,
    async search(input) {
      if (input.service === 'flights') return [];
      return (await catalog.listings(input.service))
        .filter((item) => matches(item, input))
        .map(
          (item): ReservationOffer => ({
            id: randomUUID(),
            supplierId: id,
            supplierOfferId: item.id,
            service: input.service,
            title: item.title,
            description: item.description,
            image: item.image,
            total: total(item, input),
            expiresAt: new Date(Date.now() + 15 * 60000).toISOString(),
            search: input,
            segments: [],
          }),
        );
    },
    async revalidate(offer) {
      const current = (
        await provider.search({ ...offer.search, listingId: offer.supplierOfferId })
      ).find((item) => item.supplierOfferId === offer.supplierOfferId);
      if (!current) throw new AppError('offer_expired', 'This option is no longer available.', 409);
      return { ...current, id: offer.id, expiresAt: offer.expiresAt };
    },
    book: (offer, checkout) => fulfilment.book(offer, checkout),
    cancel: (operationId) => fulfilment.cancel(operationId),
  };
  return provider;
}
