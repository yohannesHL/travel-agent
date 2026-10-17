import { randomUUID } from 'node:crypto';
import { sampleServiceListings } from '@travel/catalog';
import {
  type ReservationSearch,
  type ServiceListing,
  serviceListingSchema,
} from '@travel/contracts';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../app';
import { bookingProvider, demoContent } from '../providers';
import { MemoryRepository } from '../repository';
import { cmsServiceCatalog } from '../service-catalog';
import { createCatalogProvider } from './catalog';
import { type ReservationProvider, reservationProviders } from './reservations';

const hotelSearch: ReservationSearch = {
  service: 'hotels',
  details: {
    destination: 'Addis Ababa',
    checkIn: '2099-05-01',
    checkOut: '2099-05-04',
    guests: 4,
    rooms: 2,
    preference: 'any',
  },
};
function fixture() {
  let items = sampleServiceListings();
  const source = {
    listings: vi.fn(async (service: string) =>
      items.filter((item) => item.service === service && item.available),
    ),
  };
  const external: ReservationProvider = {
    id: 'mockoon',
    search: vi.fn(async () => []),
    revalidate: async (offer) => offer,
    book: vi.fn(async (_offer, checkout) => ({ id: checkout.operationId, reference: 'AB-TEST' })),
    cancel: vi.fn(async () => {}),
  };
  const catalog = createCatalogProvider(source, external);
  return {
    source,
    external,
    catalog,
    replace: (next: ServiceListing[]) => {
      items = next;
    },
    items,
  };
}
describe('managed service catalogue', () => {
  it('matches location, capacity, preference and a selected listing, and prices rooms/nights', async () => {
    const f = fixture();
    const [offer] = await f.catalog.search(hotelSearch);
    expect(offer?.supplierId).toBe('catalog-mockoon');
    expect(offer?.total).toEqual({ amount: 950000 * 6, currency: 'ETB' });
    expect(await f.catalog.search({ ...hotelSearch, listingId: 'unpublished-hotel' })).toEqual([]);
    expect(
      await f.catalog.search({
        service: 'hotels',
        details: { ...hotelSearch.details, destination: 'No such city' },
      }),
    ).toEqual([]);
    expect(
      await f.catalog.search({
        service: 'hotels',
        details: { ...hotelSearch.details, guests: 30, rooms: 1 },
      }),
    ).toEqual([]);
    expect(
      await f.catalog.search({
        service: 'hotels',
        details: { ...hotelSearch.details, preference: 'luxury' },
      }),
    ).toEqual([]);
    expect(f.external.search).not.toHaveBeenCalled();
  });
  it('revalidates published availability and edited CMS prices before booking', async () => {
    const f = fixture();
    const offer = (await f.catalog.search(hotelSearch))[0];
    if (!offer) throw new Error('Missing seeded hotel');
    f.replace(
      f.items.map((item) => ({
        ...item,
        unitPrice: { currency: item.unitPrice?.currency ?? 'ETB', amount: 1000000 },
      })),
    );
    expect((await f.catalog.revalidate(offer)).total.amount).toBe(6000000);
    f.replace([]);
    await expect(f.catalog.revalidate(offer)).rejects.toMatchObject({ code: 'offer_expired' });
  });
  it('filters visa assistance, car driver options and tour duration', async () => {
    const f = fixture();
    const visa = await f.catalog.search({
      service: 'visa',
      details: {
        nationality: 'Ethiopia',
        residence: 'Ethiopia',
        destination: 'Kenya',
        departureDate: '2099-05-01',
        assistance: 'documentReview',
        purpose: 'Tourism',
      },
    });
    expect(visa).toHaveLength(1);
    expect(visa[0]?.title.en).toBe('Document review');
    expect(
      await f.catalog.search({
        service: 'tours',
        details: {
          destination: 'Bali',
          departureDate: '2099-05-01',
          travellers: 2,
          durationDays: 3,
        },
      }),
    ).toEqual([]);
    const tour = await f.catalog.search({
      service: 'tours',
      details: { destination: 'Bali', departureDate: '2099-05-01', travellers: 2, durationDays: 7 },
    });
    expect(tour[0]?.total.amount).toBe(258000);
    const cars = await f.catalog.search({
      service: 'cars',
      details: {
        pickup: 'Addis Ababa Bole Airport',
        dropoff: 'Addis Ababa',
        pickupDate: '2099-05-01',
        dropoffDate: '2099-05-03',
        passengers: 2,
        driver: 'selfDrive',
      },
    });
    expect(cars.length).toBeGreaterThan(0);
    expect(cars.every((offer) => !offer.title.en.includes('Airport'))).toBe(true);
  });
  it('uses saved supplier identities after switching the active service source', async () => {
    const f = fixture();
    const routing = reservationProviders({ hotels: f.catalog, flights: f.external }, [
      f.catalog,
      f.external,
    ]);
    const repository = new MemoryRepository();
    const app = createApp({
      repository,
      content: demoContent,
      serviceCatalog: f.source,
      reservations: routing,
      provider: bookingProvider('unconfigured'),
      origins: [],
    });
    const call = (path: string, body?: unknown, token?: string) =>
      app.request(`/v1${path}`, {
        method: body ? 'POST' : 'GET',
        headers: {
          'Content-Type': 'application/json',
          'X-Client': 'mobile',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
    const account = await (
      await call('/auth/register', {
        name: 'Catalog tester',
        email: 'catalog@example.test',
        password: 'catalog-test-password',
      })
    ).json();
    expect((await call('/service-listings?service=hotels')).status).toBe(200);
    const [offer] = await (await call('/offers/search', hotelSearch, account.token)).json();
    const checkout = {
      operationId: randomUUID(),
      offerId: offer.id,
      expectedTotal: offer.total,
      contactName: 'Catalog tester',
      email: 'catalog@example.test',
      phone: '+251911123456',
      passengers: [],
    };
    f.replace(
      f.items.map((item) => ({
        ...item,
        unitPrice: { currency: item.unitPrice?.currency ?? 'ETB', amount: 1000000 },
      })),
    );
    expect((await call('/reservations', checkout, account.token)).status).toBe(409);
    expect(f.external.book).not.toHaveBeenCalled();
    f.replace(f.items);
    expect((await call('/reservations', checkout, account.token)).status).toBe(201);
    expect((await call('/reservations', checkout, account.token)).status).toBe(200);
    expect(f.external.book).toHaveBeenCalledTimes(1);
    // A booking made before the service switched to catalog still cancels with its original adapter.
    const oldId = randomUUID();
    await repository.addReservation({
      id: oldId,
      userId: account.user.id,
      offer: { ...offer, id: randomUUID(), supplierId: 'mockoon' },
      contactName: checkout.contactName,
      email: checkout.email,
      phone: checkout.phone,
      passengerNames: [],
      status: 'confirmed',
      reference: 'OLD-REF',
      createdAt: new Date().toISOString(),
    });
    expect((await call(`/reservations/${oldId}/cancel`, {}, account.token)).status).toBe(200);
    expect(f.external.cancel).toHaveBeenCalledWith(oldId);
  });
});

describe('Payload service catalogue boundary', () => {
  it('uses uploaded CMS photos and their translated alt text, retaining legacy image fallback', async () => {
    const item = sampleServiceListings().find((listing) => listing.service === 'hotels');
    if (!item) throw new Error('Missing fixture');
    const document = {
      ...item,
      slug: item.id,
      _status: 'published',
      image: item.image.url,
      imageAlt: null,
      searchTerms: [],
      photo: {
        url: '/api/media/file/hotel.jpg',
        alt: { en: 'Uploaded hotel photo', fr: 'Photo de l’hôtel' },
      },
    };
    const catalog = cmsServiceCatalog('http://127.0.0.1:3017', async () =>
      Response.json({ docs: [document], hasNextPage: false }),
    );
    expect((await catalog.listings('hotels'))[0]?.image).toEqual({
      url: 'http://127.0.0.1:3017/api/media/file/hotel.jpg',
      alt: { en: 'Uploaded hotel photo', fr: 'Photo de l’hôtel' },
    });
    document.photo.url = 'http://untrusted.example/image.jpg';
    await expect(catalog.listings('hotels')).rejects.toMatchObject({ code: 'content_unavailable' });
  });
  it('requests only published available listings and maps localized content with French fallback', async () => {
    const item = sampleServiceListings().find((listing) => listing.service === 'hotels');
    if (!item) throw new Error('Missing fixture');
    const fetcher = vi.fn<typeof fetch>(async () =>
      Response.json({
        docs: [
          {
            ...item,
            slug: item.id,
            _status: 'published',
            title: { en: 'Back-office hotel' },
            image: item.image.url,
            imageAlt: item.image.alt,
            searchTerms: [{ label: 'Addis Ababa' }],
            destinationSlug: null,
            hotelClass: null,
            driver: null,
            durationDays: null,
          },
        ],
        hasNextPage: false,
      }),
    );
    const [result] = await cmsServiceCatalog('http://localhost:3001', fetcher).listings('hotels');
    expect(result?.title).toEqual({ en: 'Back-office hotel', fr: 'Back-office hotel' });
    expect(result?.hotelClass).toBe('any');
    const url = String(fetcher.mock.calls[0]?.[0]);
    expect(url).toContain('where%5B_status%5D%5Bequals%5D=published');
    expect(url).toContain('locale=all');
  });
  it('fails closed on CMS outages or leaked draft documents instead of returning sample stock', async () => {
    await expect(
      cmsServiceCatalog(
        'http://localhost:3001',
        async () => new Response('', { status: 503 }),
      ).listings('hotels'),
    ).rejects.toMatchObject({ code: 'content_unavailable' });
    await expect(
      cmsServiceCatalog('http://localhost:3001', async () =>
        Response.json({ docs: [{ _status: 'draft' }], hasNextPage: false }),
      ).listings('hotels'),
    ).rejects.toMatchObject({ code: 'content_unavailable' });
  });
});

describe('unpriced official tour packages', () => {
  it('publishes a tour for discovery but does not offer a booking until staff sets a price and availability', async () => {
    const sample = sampleServiceListings().find((item) => item.service === 'tours');
    if (!sample) throw new Error('Missing fixture');
    const raw = {
      ...sample,
      slug: sample.id,
      _status: 'published',
      available: false,
      unitPrice: { amount: null as number | null, currency: 'ETB' },
      image: sample.image.url,
      imageAlt: sample.image.alt,
      searchTerms: [{ label: 'Bali' }],
    };
    const catalog = cmsServiceCatalog('http://localhost:3001', async () =>
      Response.json({ docs: [raw], hasNextPage: false }),
    );
    const [tour] = await catalog.listings('tours');
    expect(tour).toMatchObject({ available: false });
    expect(tour?.unitPrice).toBeUndefined();
    expect(serviceListingSchema.safeParse({ ...tour, available: true }).success).toBe(false);
    const fulfilment = fixture().external;
    const provider = createCatalogProvider(catalog, fulfilment);
    const search: ReservationSearch = {
      service: 'tours',
      details: { destination: 'Bali', departureDate: '2099-05-01', travellers: 1, durationDays: 7 },
    };
    expect(await provider.search(search)).toEqual([]);
    expect(fulfilment.book).not.toHaveBeenCalled();
    raw.unitPrice = { amount: 150000, currency: 'ETB' };
    raw.available = true;
    const offers = await provider.search(search);
    expect(offers[0]?.total).toEqual({ amount: 150000, currency: 'ETB' });
  });
});
