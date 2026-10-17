import 'dotenv/config';
import { getDemoDestinations } from '@travel/catalog';
import { registrationSchema } from '@travel/contracts';
import { getPayload } from 'payload';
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
  for (const destination of getDemoDestinations('en')) {
    const existing = await payload.find({
      collection: 'destinations',
      where: { slug: { equals: destination.slug } },
      limit: 1,
    });
    if (existing.totalDocs > 0) continue; // Rerunning the seed must not overwrite editorial changes.
    const data = {
      ...destination,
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
  console.log('Staff account and translated destinations are ready.');
} finally {
  await payload.destroy();
}
// Payload's development config watcher can outlive its database pool in a CLI process.
process.exit(0);
