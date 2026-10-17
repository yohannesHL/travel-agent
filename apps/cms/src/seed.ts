import 'dotenv/config';
import { getDemoDestinations, sampleServiceListings } from '@travel/catalog';
import { registrationSchema } from '@travel/contracts';
import { getPayload } from 'payload';
import { jankaTours } from './janka-tours';
import config from './payload.config';

const admin = registrationSchema.parse({
  name: 'Travel administrator',
  email: process.env.CMS_ADMIN_EMAIL,
  password: process.env.CMS_ADMIN_PASSWORD,
});
const payload = await getPayload({ config });
try {
  const existingAdmin = await payload.find({
    collection: 'staff',
    where: { email: { equals: admin.email } },
    limit: 1,
  });
  if (existingAdmin.totalDocs === 0)
    await payload.create({
      collection: 'staff',
      data: { ...admin, role: 'admin' },
      overrideAccess: true,
    });
  const officialTours = await payload.find({
    collection: 'service-listings',
    where: { slug: { in: jankaTours.map((tour) => `janka-${tour.slug}`) } },
    limit: 1,
    overrideAccess: true,
  });
  const hasOfficialTours = officialTours.totalDocs > 0;
  for (const destination of hasOfficialTours ? [] : getDemoDestinations('en')) {
    const existing = await payload.find({
      collection: 'destinations',
      where: { slug: { equals: destination.slug } },
      limit: 1,
    });
    if (existing.totalDocs > 0) continue; // Rerunning the seed must not overwrite editorial changes.
    const data = {
      ...destination,
      price: destination.price ?? { currency: 'ETB' as const },
      tags: destination.tags.map((label) => ({ label })),
      highlights: destination.highlights.map((label) => ({ label })),
      _status: 'published' as const,
    };
    const created = await payload.create({
      collection: 'destinations',
      data,
      locale: 'en',
      overrideAccess: true,
    });
    const french = getDemoDestinations('fr').find((item) => item.slug === destination.slug);
    if (french)
      await payload.update({
        collection: 'destinations',
        id: created.id,
        locale: 'fr',
        overrideAccess: true,
        data: {
          ...french,
          tags: created.tags?.map((tag, i) => ({ id: tag.id, label: french.tags[i] ?? tag.label })),
          highlights: created.highlights?.map((highlight, i) => ({
            id: highlight.id,
            label: french.highlights[i] ?? highlight.label,
          })),
          _status: 'published',
        },
      });
  }
  for (const listing of sampleServiceListings()) {
    if (hasOfficialTours && listing.service === 'tours') continue;
    const existing = await payload.find({
      collection: 'service-listings',
      where: { slug: { equals: listing.id } },
      limit: 1,
    });
    if (existing.totalDocs > 0 && process.env.CMS_REFRESH_SAMPLE_CONTENT !== '1') continue;
    let photo: number | undefined;
    if (process.env.CMS_IMPORT_SAMPLE_IMAGES === '1') {
      const filename = `${listing.id}.jpg`;
      const media = await payload.find({
        collection: 'media',
        where: { filename: { equals: filename } },
        limit: 1,
      });
      if (media.docs[0]) photo = media.docs[0].id;
      else {
        const response = await fetch(listing.image.url, { signal: AbortSignal.timeout(20000) });
        if (!response.ok) throw new Error(`Could not load photo for ${listing.id}`);
        const bytes = Buffer.from(await response.arrayBuffer());
        const uploaded = await payload.create({
          collection: 'media',
          data: { alt: listing.image.alt.en },
          locale: 'en',
          overrideAccess: true,
          file: { data: bytes, mimetype: 'image/jpeg', name: filename, size: bytes.length },
        });
        await payload.update({
          collection: 'media',
          id: uploaded.id,
          locale: 'fr',
          overrideAccess: true,
          data: { alt: listing.image.alt.fr },
        });
        photo = uploaded.id;
      }
    }
    const data = {
      ...listing,
      unitPrice: listing.unitPrice ?? { currency: 'ETB' as const },
      id: undefined,
      slug: listing.id,
      title: listing.title.en,
      description: listing.description.en,
      location: listing.location.en,
      image: listing.image.url,
      imageAlt: listing.image.alt.en,
      ...(photo ? { photo } : {}),
      searchTerms: listing.searchTerms.map((label) => ({ label })),
      _status: 'published' as const,
    };
    const created = existing.docs[0]
      ? await payload.update({
          collection: 'service-listings',
          id: existing.docs[0].id,
          data,
          locale: 'en',
          overrideAccess: true,
        })
      : await payload.create({
          collection: 'service-listings',
          data,
          locale: 'en',
          overrideAccess: true,
        });
    await payload.update({
      collection: 'service-listings',
      id: created.id,
      locale: 'fr',
      overrideAccess: true,
      data: {
        title: listing.title.fr,
        description: listing.description.fr,
        location: listing.location.fr,
        imageAlt: listing.image.alt.fr,
        _status: 'published',
      },
    });
  }
  console.log(
    process.env.CMS_REFRESH_SAMPLE_CONTENT === '1'
      ? 'Sample service listings refreshed. Other listings and destinations were preserved.'
      : 'Translated destinations and service listings are ready. Existing editorial content was preserved.',
  );
} finally {
  await payload.destroy();
}
// Payload's development config watcher can outlive its database pool in a CLI process.
process.exit(0);
