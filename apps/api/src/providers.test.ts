import { getDemoDestinations, sampleServiceListings } from '@travel/catalog';
import { describe, expect, it } from 'vitest';
import { cmsContent } from './providers';

describe('CMS tour overview', () => {
  it('uses the linked service listing for editable content and only exposes an available per-person price', async () => {
    const sample = getDemoDestinations('en')[0];
    const tour = sampleServiceListings().find((item) => item.destinationSlug === sample?.slug);
    if (!sample || !tour) throw new Error('Missing fixtures');
    const document = {
      ...sample,
      price: { amount: null, currency: 'ETB' },
      tags: sample.tags.map((label) => ({ label })),
      highlights: sample.highlights.map((label) => ({ label })),
    };
    const source = cmsContent('http://cms.test', { listings: async () => [tour] }, async () =>
      Response.json({ docs: [document], hasNextPage: false }),
    );
    tour.available = false;
    tour.unitPrice = undefined;
    const [unpriced] = await source.destinations('en');
    expect(unpriced?.price).toBeUndefined();
    tour.title.en = 'Updated package name';
    tour.image.url = 'http://cms.test/api/media/file/new-photo.jpg';
    tour.unitPrice = { amount: 125000, currency: 'ETB' };
    tour.available = true;
    const [updated] = await source.destinations('en');
    expect(updated).toMatchObject({
      name: 'Updated package name',
      image: tour.image.url,
      price: tour.unitPrice,
    });
    tour.available = false;
    expect((await source.destinations('en'))[0]?.price).toBeUndefined();
  });
});
