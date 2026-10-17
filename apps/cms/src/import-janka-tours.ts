import 'dotenv/config';
import { writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { getDemoDestinations, sampleServiceListings } from '@travel/catalog';
import { getPayload } from 'payload';
import { jankaTours } from './janka-tours';
import config from './payload.config';

// Run explicitly against the intended CMS. Existing official records are never overwritten.
const payload = await getPayload({ config });
try {
  const destinations = await payload.find({
    collection: 'destinations',
    locale: 'all',
    limit: 1000,
    draft: true,
    overrideAccess: true,
  });
  const listings = await payload.find({
    collection: 'service-listings',
    where: { service: { equals: 'tours' } },
    locale: 'all',
    limit: 1000,
    draft: true,
    overrideAccess: true,
  });
  if (destinations.hasNextPage || listings.hasNextPage)
    throw new Error('Catalogue exceeds import limit; no records changed.');
  const backup = path.join(tmpdir(), `janka-tours-backup-${Date.now()}.json`);
  await writeFile(
    backup,
    JSON.stringify({ destinations: destinations.docs, tourListings: listings.docs }, null, 2),
  );
  console.log(`Catalogue backup: ${backup}`);

  for (const [index, tour] of jankaTours.entries()) {
    const filename = `janka-tour-${tour.slug}.jpg`;
    const media = await payload.find({
      collection: 'media',
      where: { filename: { equals: filename } },
      limit: 1,
      overrideAccess: true,
    });
    let photo = media.docs[0];
    if (!photo) {
      const response = await fetch(tour.image, { signal: AbortSignal.timeout(30000) });
      if (!response.ok || !response.headers.get('content-type')?.startsWith('image/'))
        throw new Error(`Could not download ${tour.slug} photo`);
      const bytes = Buffer.from(await response.arrayBuffer());
      photo = await payload.create({
        collection: 'media',
        locale: 'en',
        overrideAccess: true,
        data: { alt: tour.en.imageAlt },
        file: { data: bytes, mimetype: 'image/jpeg', name: filename, size: bytes.length },
      });
      await payload.update({
        collection: 'media',
        id: photo.id,
        locale: 'fr',
        overrideAccess: true,
        data: { alt: tour.fr.imageAlt },
      });
    }
    if (!photo.url) throw new Error(`Missing uploaded photo URL for ${tour.slug}`);
    const image = new URL(photo.url, process.env.CMS_URL ?? 'http://localhost:3001').href;
    const existingDestination = destinations.docs.find((item) => item.slug === tour.slug);
    if (!existingDestination) {
      const created = await payload.create({
        collection: 'destinations',
        locale: 'en',
        overrideAccess: true,
        data: {
          slug: tour.slug,
          ...tour.en,
          region: tour.region,
          durationDays: tour.durationDays,
          image,
          price: { amount: null, currency: 'ETB' },
          tags: tour.en.tags.map((label) => ({ label })),
          highlights: tour.en.highlights.map((label) => ({ label })),
          _status: 'published',
        },
      });
      await payload.update({
        collection: 'destinations',
        id: created.id,
        locale: 'fr',
        overrideAccess: true,
        data: {
          ...tour.fr,
          tags: created.tags?.map((tag, i) => ({
            id: tag.id,
            label: tour.fr.tags[i] ?? tag.label,
          })),
          highlights: created.highlights?.map((highlight, i) => ({
            id: highlight.id,
            label: tour.fr.highlights[i] ?? highlight.label,
          })),
          _status: 'published',
        },
      });
    }
    const listingSlug = `janka-${tour.slug}`;
    if (!listings.docs.some((item) => item.slug === listingSlug)) {
      const created = await payload.create({
        collection: 'service-listings',
        locale: 'en',
        overrideAccess: true,
        data: {
          slug: listingSlug,
          service: 'tours',
          title: tour.en.name,
          description: tour.en.description,
          location: tour.en.location,
          photo: photo.id,
          image: tour.image,
          imageAlt: tour.en.imageAlt,
          durationDays: tour.durationDays,
          destinationSlug: tour.slug,
          unitPrice: { amount: null, currency: 'ETB' },
          priceUnit: 'person',
          capacity: 1,
          available: false,
          searchTerms: tour.searchTerms.map((label) => ({ label })),
          sortOrder: index,
          _status: 'published',
        },
      });
      await payload.update({
        collection: 'service-listings',
        id: created.id,
        locale: 'fr',
        overrideAccess: true,
        data: {
          title: tour.fr.name,
          description: tour.fr.description,
          location: tour.fr.location,
          imageAlt: tour.fr.imageAlt,
          _status: 'published',
        },
      });
    }
    console.log(`Ready: ${tour.en.name} (${tour.durationDays} days)`);
  }
  // Retire only the known sample tours, after all official packages have been imported.
  // Drafts and their version history remain available to staff; no records are deleted.
  const sampleDestinations = new Set(getDemoDestinations('en').map((item) => item.slug));
  const sampleTours = new Set(
    sampleServiceListings()
      .filter((item) => item.service === 'tours')
      .map((item) => item.id),
  );
  for (const item of destinations.docs)
    if (sampleDestinations.has(item.slug) && item._status !== 'draft')
      await payload.update({
        collection: 'destinations',
        id: item.id,
        overrideAccess: true,
        data: { _status: 'draft' },
      });
  for (const item of listings.docs)
    if (item.slug && sampleTours.has(item.slug) && item._status !== 'draft')
      await payload.update({
        collection: 'service-listings',
        id: item.id,
        overrideAccess: true,
        data: { _status: 'draft', available: false },
      });
  console.log(
    'Official tours imported. Sample tours retained as drafts; other services preserved.',
  );
} finally {
  await payload.destroy();
}
process.exit(0);
